import { useState, useEffect, useCallback, useRef } from 'react';
import type { PokemonCard } from './models/card';
import { getCollectionItemKey } from './models/collection';
import type { CollectionItem, FinishType } from './models/collection';
import type { BackupData, ValidationSummary } from './models/backup';
import { isCardFormatLegal, CARD_REGULATION_MARK_OVERRIDES } from './utils/legality';
import { inferAvailableFinishes } from './utils/finishTypes';
import { pokemonApi } from './services/pokemonApi';
import { collectionStorage } from './services/collectionStorage';
import { backupService } from './services/backupService';
import './App.css';
/**
 * Utility to map long/technical finish strings to brief, user-friendly labels.
 * Normal -> Normal, Holofoil -> Holo, ReverseHolofoil -> Reverse
 */
export function formatFinishName(finish: string): string {
  const lower = finish.toLowerCase();
  if (lower === 'holofoil') return 'Holo';
  if (lower === 'reverseholofoil') return 'Reverse';
  return finish.charAt(0).toUpperCase() + finish.slice(1);
}

function App() {
  // Navigation & Core States
  const [activeTab, setActiveTab] = useState<'search' | 'collection' | 'settings'>('search');
  const [collection, setCollection] = useState<CollectionItem[]>([]);
  const [changesSinceBackup, setChangesSinceBackup] = useState<number>(0);
  const [lastBackupAt, setLastBackupAt] = useState<string>('');
  const [apiKey, setApiKey] = useState<string>('');

  // Search Tab States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchFormat, setSearchFormat] = useState<'standard' | 'standard_current' | 'expanded' | 'all'>('standard');
  const [searchSupertype, setSearchSupertype] = useState<'all' | 'Pokémon' | 'Trainer' | 'Energy'>('all');
  const [viewMode, setViewMode] = useState<'text' | 'image'>('text');
  const [searchResults, setSearchResults] = useState<PokemonCard[]>([]);
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string>('');

  // Collection Tab States
  const [colSearchQuery, setColSearchQuery] = useState<string>('');
  const [colFormat, setColFormat] = useState<'standard' | 'standard_current' | 'expanded' | 'all'>('all');
  const [colSupertype, setColSupertype] = useState<'all' | 'Pokémon' | 'Trainer' | 'Energy'>('all');
  const [colViewMode, setColViewMode] = useState<'text' | 'image'>('text');
  const [cardSize, setCardSize] = useState<number>(220);


  // Settings Tab States
  const [settingsApiKey, setSettingsApiKey] = useState<string>('');
  const [importSummary, setImportSummary] = useState<ValidationSummary | null>(null);
  const [importData, setImportData] = useState<BackupData | null>(null);
  const [importType, setImportType] = useState<'merge' | 'replace'>('merge');
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Warning thresholds
  const BACKUP_WARNING_THRESHOLD = 10;

  /* ==========================================
     Core Loading on Mount
     ========================================== */
  useEffect(() => {
    const loadAppData = async () => {
      try {
        const storedItems = await collectionStorage.getAllItems();
        setCollection(storedItems);
        setChangesSinceBackup(collectionStorage.getChangesSinceBackup());
        setLastBackupAt(collectionStorage.getLastBackupAt());
        
        const storedKey = pokemonApi.getApiKey();
        setApiKey(storedKey);
        setSettingsApiKey(storedKey);
      } catch (err) {
        console.error('Failed to initialize app data:', err);
      }
    };

    loadAppData();
  }, []);

  /**
   * Refreshes the local memory states from core storage.
   */
  const refreshStorageStates = useCallback(async () => {
    const items = await collectionStorage.getAllItems();
    setCollection(items);
    setChangesSinceBackup(collectionStorage.getChangesSinceBackup());
    setLastBackupAt(collectionStorage.getLastBackupAt());
  }, []);

  /* ==========================================
     API Search Debouncing
     ========================================== */
  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError('');
      return;
    }

    setSearchLoading(true);
    setSearchError('');

    const debounceTimer = setTimeout(async () => {
      try {
        const results = await pokemonApi.searchCards({
          query: searchQuery,
          format: searchFormat,
          supertype: searchSupertype,
        });
        setSearchResults(results);
      } catch (err: any) {
        setSearchError(err.message || 'An unexpected error occurred while fetching cards.');
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 450); // 450ms debounce window

    return () => clearTimeout(debounceTimer);
  }, [searchQuery, searchFormat, searchSupertype]);

  /* ==========================================
     Card Quantity Helpers & Mutators
     ========================================== */
  
  // Quick map to easily check owned count of specific printings/finishes in O(1)
  const ownedQuantitiesMap = useCallback(() => {
    const map = new Map<string, number>();
    collection.forEach((item) => {
      map.set(item.id, item.quantity);
    });
    return map;
  }, [collection]);

  const getOwnedQuantity = (cardId: string, finishType: FinishType): number => {
    const key = getCollectionItemKey(cardId, finishType);
    return ownedQuantitiesMap().get(key) || 0;
  };

  const handleAddCard = async (card: PokemonCard, finishType: FinishType) => {
    try {
      await collectionStorage.addCardVariant(card, finishType);
      await refreshStorageStates();
    } catch (err: any) {
      alert(err.message || 'Failed to save card. Check browser IndexedDB permissions.');
    }
  };

  const handleRemoveCard = async (cardId: string, finishType: FinishType) => {
    try {
      await collectionStorage.removeCardVariant(cardId, finishType);
      await refreshStorageStates();
    } catch (err: any) {
      alert(err.message || 'Failed to subtract card.');
    }
  };

  /* ==========================================
     Backup & Import Actions
     ========================================== */
  const handleExportBackup = async () => {
    try {
      await backupService.exportBackup();
      await refreshStorageStates();
    } catch (err: any) {
      alert(err.message || 'Export failed.');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportMessage(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const { summary, backupData } = backupService.validateBackupFile(text);
      setImportSummary(summary);
      if (summary.isValid && backupData) {
        setImportData(backupData);
      } else {
        setImportData(null);
      }
    };
    reader.readAsText(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleApplyImport = async () => {
    if (!importData || !importSummary) return;

    try {
      if (importType === 'replace') {
        const confirmReplace = window.confirm(
          'WARNING: Selecting "Replace" will completely wipe your current local browser collection and replace it with this backup. This cannot be undone. Are you sure you wish to proceed?'
        );
        if (!confirmReplace) return;

        await backupService.replaceImport(importData.items);
        setImportMessage({
          type: 'success',
          text: `Collection successfully replaced! Loaded ${importSummary.itemCount} card variants.`,
        });
      } else {
        // Merge import
        const summary = await backupService.mergeImport(importData.items);
        setImportMessage({
          type: 'success',
          text: `Import merged successfully! Added ${summary.added} new card variations, and updated quantities for ${summary.merged} existing cards.`,
        });
      }

      // Cleanup import form
      setImportSummary(null);
      setImportData(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Reload states
      await refreshStorageStates();
    } catch (err: any) {
      setImportMessage({
        type: 'error',
        text: err.message || 'Import operation failed.',
      });
    }
  };

  /* ==========================================
     API Key Configuration
     ========================================== */
  const handleSaveApiKey = () => {
    pokemonApi.setApiKey(settingsApiKey);
    const savedKey = pokemonApi.getApiKey();
    setApiKey(savedKey);
    alert('Pokémon TCG API key successfully updated locally.');
  };

  const handleClearCache = () => {
    pokemonApi.clearCache();
    alert('Session cache cleared successfully.');
  };

  // Simple helper to infer card supertype from name for backward compatibility with older database records
  const inferSupertypeFromName = (name: string): string => {
    const lower = name.toLowerCase();
    
    // Basic & Special Energy
    if (lower.endsWith('energy') || lower.includes('double turbo') || lower.includes('reversal energy') || lower.includes('jet energy') || lower.includes('luminous energy')) {
      return 'Energy';
    }
    
    // Common trainers
    const commonTrainers = ['switch', 'ball', 'rod', 'candy', 'catcher', 'vessel', 'poffin', 'vacuum', 'glasses', 'retrieval', 'pad', 'share', 'helmet', 'research', 'orders', 'iono', 'tablet', 'belt', 'cape', 'stadium', 'map', 'board', 'pokenav'];
    if (commonTrainers.some(term => lower.includes(term))) {
      return 'Trainer';
    }
    
    return 'Pokémon';
  };

  /* ==========================================
     Collection Filtering & Grouping Logic
     ========================================== */
  const getFilteredCollection = (): CollectionItem[] => {
    return collection.filter((item) => {
      // Name Search
      const nameMatch = item.name.toLowerCase().includes(colSearchQuery.toLowerCase());
      
      // Legality Filter
      const formatMatch = isCardFormatLegal(item.legalities, colFormat, item.name, item.regulationMark, item.cardId);

      // Supertype Filter
      let supertypeMatch = true;
      if (colSupertype !== 'all') {
        const itemSupertype = (item.supertype || inferSupertypeFromName(item.name)).toLowerCase();
        const targetSupertype = colSupertype.toLowerCase();
        supertypeMatch = itemSupertype === (targetSupertype === 'pokémon' ? 'pokémon' : targetSupertype);
      }

      return nameMatch && formatMatch && supertypeMatch;
    });
  };



  // Filter search results client-side with standard-legal overrides and supertype matches, sorted newest first
  const filteredSearchResults = searchResults
    .filter((card) => {
      const isLegal = isCardFormatLegal(card.legalities, searchFormat, card.name, card.regulationMark, card.id);
      const matchesSupertype = searchSupertype === 'all' || card.supertype.toLowerCase() === (searchSupertype === 'Pokémon' ? 'pokémon' : searchSupertype.toLowerCase());
      return isLegal && matchesSupertype;
    })
    .sort((a, b) => {
      const dateA = a.set.releaseDate || '';
      const dateB = b.set.releaseDate || '';
      const dateCompare = dateB.localeCompare(dateA);
      if (dateCompare !== 0) return dateCompare;

      const nameCompare = a.name.localeCompare(b.name);
      if (nameCompare !== 0) return nameCompare;

      const numA = parseInt(a.number, 10) || 0;
      const numB = parseInt(b.number, 10) || 0;
      return numA - numB;
    });

  // Compute stats
  const totalOwnedCards = collection.reduce((sum, item) => sum + item.quantity, 0);
  const uniqueCardVariations = collection.length;
  const uniquePlayableCardsCount = new Set(collection.map((item) => item.normalizedName)).size;

  return (
    <>
      {/* 1. Header (Brand and Nav Tabs) */}
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon" />
          <span className="brand-name">PokéPlayer Collection</span>
        </div>
        <nav className="nav-links">
          <button
            type="button"
            id="nav-search-tab"
            className={`nav-btn ${activeTab === 'search' ? 'active' : ''}`}
            onClick={() => setActiveTab('search')}
          >
            Search Cards
          </button>
          <button
            type="button"
            id="nav-collection-tab"
            className={`nav-btn ${activeTab === 'collection' ? 'active' : ''}`}
            onClick={() => setActiveTab('collection')}
          >
            My Collection ({totalOwnedCards})
          </button>
          <button
            type="button"
            id="nav-backup-tab"
            className={`nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            Backup & Settings
          </button>
        </nav>
      </header>

      {/* 2. Primary Warning Banner (Backup reminders) */}
      {changesSinceBackup >= BACKUP_WARNING_THRESHOLD && (
        <div className="backup-alert-banner">
          <div className="backup-alert-info">
            <span className="backup-alert-icon">!</span>
            <span className="backup-alert-text">
              You have made <strong>{changesSinceBackup} modifications</strong> since your last local backup export. Backup your collection file to safeguard against browser data loss.
            </span>
          </div>
          <button
            type="button"
            className="backup-alert-action"
            onClick={handleExportBackup}
          >
            Backup Now
          </button>
        </div>
      )}

      {/* 3. Main Display Tabs Router */}
      <main className="main-content">
        
        {/* ==========================================
           TAB: SEARCH CARDS
           ========================================== */}
        {activeTab === 'search' && (
          <div id="tab-content-search">
            
            {/* Search inputs panel */}
            <section className="search-controls">
              <div className="input-group">
                <label className="input-label" htmlFor="card-name-input">
                  Card Name
                </label>
                <input
                  id="card-name-input"
                  className="search-input"
                  type="text"
                  placeholder="Enter 3+ characters (e.g. Charizard, Iono)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoComplete="off"
                />
              </div>

              <div className="input-group" style={{ flex: '0 0 auto', minWidth: 'auto' }}>
                <span className="input-label">Format Legality</span>
                <div className="format-toggle-container">
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchFormat === 'standard' ? 'active' : ''}`}
                    data-format="standard"
                    onClick={() => setSearchFormat('standard')}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchFormat === 'standard_current' ? 'active' : ''}`}
                    data-format="standard_current"
                    onClick={() => setSearchFormat('standard_current')}
                  >
                    Standard Current
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchFormat === 'expanded' ? 'active' : ''}`}
                    data-format="expanded"
                    onClick={() => setSearchFormat('expanded')}
                  >
                    Expanded
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchFormat === 'all' ? 'active' : ''}`}
                    data-format="all"
                    onClick={() => setSearchFormat('all')}
                  >
                    All Cards
                  </button>
                </div>
              </div>

              <div className="input-group" style={{ flex: '0 0 auto', minWidth: 'auto' }}>
                <span className="input-label">Card Type</span>
                <div className="format-toggle-container">
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchSupertype === 'all' ? 'active' : ''}`}
                    onClick={() => setSearchSupertype('all')}
                  >
                    All Types
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchSupertype === 'Pokémon' ? 'active' : ''}`}
                    onClick={() => setSearchSupertype('Pokémon')}
                  >
                    Pokémon
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchSupertype === 'Trainer' ? 'active' : ''}`}
                    onClick={() => setSearchSupertype('Trainer')}
                  >
                    Trainers
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${searchSupertype === 'Energy' ? 'active' : ''}`}
                    onClick={() => setSearchSupertype('Energy')}
                  >
                    Energy
                  </button>
                </div>
              </div>

              <div className="input-group" style={{ flex: '0 0 auto', minWidth: 'auto' }}>
                <span className="input-label">View Layout</span>
                <div className="view-toggle-container">
                  <button
                    type="button"
                    className={`view-toggle-btn ${viewMode === 'text' ? 'active' : ''}`}
                    onClick={() => setViewMode('text')}
                  >
                    Text-First
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn ${viewMode === 'image' ? 'active' : ''}`}
                    onClick={() => setViewMode('image')}
                  >
                    Images
                  </button>
                </div>
              </div>

              {viewMode === 'image' && (
                <div className="input-group" style={{ flex: '0 0 auto', minWidth: '160px' }}>
                  <span className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Card Size</span>
                    <span style={{ color: 'var(--color-standard)', fontWeight: 'bold' }}>{cardSize}px</span>
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', height: '38px', padding: '0 4px' }}>
                    <input
                      type="range"
                      min="120"
                      max="350"
                      value={cardSize}
                      onChange={(e) => setCardSize(parseInt(e.target.value, 10))}
                      style={{
                        width: '100%',
                        cursor: 'pointer',
                        accentColor: 'var(--color-standard)',
                      }}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Results views rendering */}
            {searchLoading && (
              <div className="state-container">
                <div className="spinner" />
                <h3 className="state-title">Querying Pokémon API...</h3>
                <p className="state-description">Searching matches. This will only take a moment.</p>
              </div>
            )}

            {searchError && (
              <div className="state-container">
                <div className="error-badge">API Communication Error</div>
                <h3 className="state-title" style={{ color: 'var(--color-danger)' }}>
                  Fetch Request Failed
                </h3>
                <p className="state-description">{searchError}</p>
              </div>
            )}

            {!searchLoading && !searchError && filteredSearchResults.length === 0 && (
              <div className="state-container">
                <h3 className="state-title">
                  {searchQuery.trim().length >= 3 ? 'No matching cards found' : 'Ready to search'}
                </h3>
                <p className="state-description">
                  {searchQuery.trim().length >= 3
                    ? 'Double-check spelling, try standard wildcards, or select a broader format filter.'
                    : 'Search for playable card variants from the official Pokémon TCG repository.'}
                </p>
              </div>
            )}

            {!searchLoading && !searchError && filteredSearchResults.length > 0 && (
              <>
                {/* 1. TEXT-FIRST RESULT ROW VIEW */}
                {viewMode === 'text' ? (
                  <div className="results-grid">
                    {filteredSearchResults.map((card) => {
                      const finishes = inferAvailableFinishes(card);
                      return (
                        <div key={card.id} className="search-row">
                          
                          {/* Left: Optional Thumbnail Preview */}
                          <div
                            className="card-thumbnail"
                            style={{ backgroundImage: `url(${card.images.small})` }}
                            title="Hover to expand"
                          />

                          {/* Center: Details Panel */}
                          <div className="card-details-main">
                            <div className="card-title-row">
                              <span className="card-title-name">{card.name}</span>
                              {isCardFormatLegal(card.legalities, 'standard', card.name, card.regulationMark, card.id) && (
                                <span className="badge badge-standard">Standard</span>
                              )}
                              {!isCardFormatLegal(card.legalities, 'standard', card.name, card.regulationMark, card.id) &&
                               isCardFormatLegal(card.legalities, 'expanded', card.name, card.regulationMark, card.id) && (
                                <span className="badge badge-expanded">Expanded</span>
                              )}
                              {!isCardFormatLegal(card.legalities, 'standard', card.name, card.regulationMark, card.id) &&
                               !isCardFormatLegal(card.legalities, 'expanded', card.name, card.regulationMark, card.id) && (
                                <span className="badge badge-unlimited">Unlimited</span>
                              )}
                            </div>
                            <div className="card-meta-row">
                              <span>Set: {card.set.name}</span>
                              <span className="meta-divider">•</span>
                              <span>No: {card.number}/{card.set.printedTotal}</span>
                              {(CARD_REGULATION_MARK_OVERRIDES[card.id] || card.regulationMark) && (
                                <>
                                  <span className="meta-divider">•</span>
                                  <span>Mark: {CARD_REGULATION_MARK_OVERRIDES[card.id] || card.regulationMark}</span>
                                </>
                              )}
                              {card.rarity && (
                                <>
                                  <span className="meta-divider">•</span>
                                  <span>{card.rarity}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Right: Fine-tuned Mutations Add/Remove */}
                          <div className="controls-container">
                            {finishes.map((finish) => {
                              const qty = getOwnedQuantity(card.id, finish);
                              return (
                                <div key={finish} className="variant-control-pill">
                                  <span className="variant-name">{formatFinishName(finish)}</span>
                                  <button
                                    type="button"
                                    className="mutator-btn btn-remove"
                                    disabled={qty === 0}
                                    onClick={() => handleRemoveCard(card.id, finish)}
                                  >
                                    -
                                  </button>
                                  <span className={`owned-badge-count ${qty > 0 ? 'owned-active' : ''}`}>
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    className="mutator-btn btn-add"
                                    onClick={() => handleAddCard(card, finish)}
                                  >
                                    +
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  
                  /* 2. GRID COMPONENT (IMAGE VIEW) */
                  <div className="image-results-grid" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${cardSize}px, 1fr))` }}>
                    {filteredSearchResults.map((card) => {
                      const finishes = inferAvailableFinishes(card);
                      
                      // Calculate dynamic proportional style values based on cardSize
                      const scale = cardSize / 220;
                      const panePadding = `${Math.max(6, Math.min(16, scale * 14))}px`;
                      const paneGap = `${Math.max(4, Math.min(12, scale * 10))}px`;
                      const controlGap = `${Math.max(3, Math.min(8, scale * 6))}px`;
                      const pillPadding = `${Math.max(2, Math.min(8, scale * 4))}px ${Math.max(4, Math.min(12, scale * 8))}px`;
                      const fontSizeVariant = `${Math.max(0.52, Math.min(0.82, scale * 0.68))}rem`;
                      const fontSizeQty = `${Math.max(0.6, Math.min(0.9, scale * 0.78))}rem`;
                      const btnSize = `${Math.max(15, Math.min(24, scale * 20))}px`;
                      const btnFontSize = `${Math.max(0.6, Math.min(0.9, scale * 0.75))}rem`;
                      const badgeSize = `${Math.max(14, Math.min(22, scale * 18))}px`;
                      const titleFontSize = `${Math.max(0.7, Math.min(1.05, scale * 0.95))}rem`;
                      const metaFontSize = `${Math.max(0.55, Math.min(0.8, scale * 0.75))}rem`;

                      return (
                        <div key={card.id} className="image-card">
                          <div className="card-img-container">
                            <img
                              src={card.images.small}
                              className="card-img"
                              alt={card.name}
                              loading="lazy"
                            />
                          </div>
                          <div className="card-info-pane" style={{ padding: panePadding, gap: paneGap }}>
                            <div className="card-info-text">
                              <span className="card-img-title" style={{ fontSize: titleFontSize }}>{card.name}</span>
                              <span className="card-img-meta" style={{ fontSize: metaFontSize }}>
                                {card.set.name} • #{card.number}
                              </span>
                            </div>
                            <div className="controls-container" style={{ width: '100%', flexDirection: 'column', alignItems: 'stretch', gap: controlGap }}>
                              {finishes.map((finish) => {
                                const qty = getOwnedQuantity(card.id, finish);
                                return (
                                  <div key={finish} className="variant-control-pill" style={{ justifyContent: 'space-between', padding: pillPadding }}>
                                    <span className="variant-name" style={{ fontSize: fontSizeVariant, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }} title={formatFinishName(finish)}>
                                      {formatFinishName(finish)}
                                    </span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <button
                                        type="button"
                                        className="mutator-btn btn-remove"
                                        disabled={qty === 0}
                                        onClick={() => handleRemoveCard(card.id, finish)}
                                        style={{ width: btnSize, height: btnSize, fontSize: btnFontSize }}
                                      >
                                        -
                                      </button>
                                      <span className={`owned-badge-count ${qty > 0 ? 'owned-active' : ''}`} style={{ minWidth: badgeSize, height: badgeSize, fontSize: fontSizeQty }}>
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        className="mutator-btn btn-add"
                                        onClick={() => handleAddCard(card, finish)}
                                        style={{ width: btnSize, height: btnSize, fontSize: btnFontSize }}
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ==========================================
           TAB: MY COLLECTION
           ========================================== */}
        {activeTab === 'collection' && (
          <div id="tab-content-collection">
            
            {/* Quick Metrics */}
            <section className="collection-stats">
              <div className="stat-item">
                <span>Total Cards:</span>
                <span className="stat-value">{totalOwnedCards}</span>
              </div>
              <div className="stat-item">
                <span>Playable Card Groups:</span>
                <span className="stat-value" style={{ color: 'var(--color-standard)' }}>
                  {uniquePlayableCardsCount}
                </span>
              </div>
              <div className="stat-item">
                <span>Unique Variations:</span>
                <span className="stat-value" style={{ color: 'var(--color-expanded)' }}>
                  {uniqueCardVariations}
                </span>
              </div>
            </section>

            {/* Collection Filters */}
            <section className="search-controls" style={{ padding: '16px 20px', gap: '12px' }}>
              <div className="input-group" style={{ minWidth: '200px' }}>
                <input
                  type="text"
                  className="search-input"
                  placeholder="Filter collection by name..."
                  value={colSearchQuery}
                  onChange={(e) => setColSearchQuery(e.target.value)}
                />
              </div>

              <div className="input-group" style={{ flex: '0 0 auto', minWidth: 'auto' }}>
                <div className="format-toggle-container">
                  <button
                    type="button"
                    className={`format-toggle-btn ${colFormat === 'standard' ? 'active' : ''}`}
                    data-format="standard"
                    onClick={() => setColFormat('standard')}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${colFormat === 'standard_current' ? 'active' : ''}`}
                    data-format="standard_current"
                    onClick={() => setColFormat('standard_current')}
                  >
                    Standard Current
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${colFormat === 'expanded' ? 'active' : ''}`}
                    data-format="expanded"
                    onClick={() => setColFormat('expanded')}
                  >
                    Expanded
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${colFormat === 'all' ? 'active' : ''}`}
                    data-format="all"
                    onClick={() => setColFormat('all')}
                  >
                    All Legalities
                  </button>
                </div>
              </div>

              <div className="input-group" style={{ flex: '0 0 auto', minWidth: 'auto' }}>
                <div className="format-toggle-container">
                  <button
                    type="button"
                    className={`format-toggle-btn ${colSupertype === 'all' ? 'active' : ''}`}
                    onClick={() => setColSupertype('all')}
                  >
                    All Types
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${colSupertype === 'Pokémon' ? 'active' : ''}`}
                    onClick={() => setColSupertype('Pokémon')}
                  >
                    Pokémon
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${colSupertype === 'Trainer' ? 'active' : ''}`}
                    onClick={() => setColSupertype('Trainer')}
                  >
                    Trainers
                  </button>
                  <button
                    type="button"
                    className={`format-toggle-btn ${colSupertype === 'Energy' ? 'active' : ''}`}
                    onClick={() => setColSupertype('Energy')}
                  >
                    Energy
                  </button>
                </div>
              </div>

              <div className="input-group" style={{ flex: '0 0 auto', minWidth: 'auto' }}>
                <div className="view-toggle-container">
                  <button
                    type="button"
                    className={`view-toggle-btn ${colViewMode === 'text' ? 'active' : ''}`}
                    onClick={() => setColViewMode('text')}
                  >
                    Text-First
                  </button>
                  <button
                    type="button"
                    className={`view-toggle-btn ${colViewMode === 'image' ? 'active' : ''}`}
                    onClick={() => setColViewMode('image')}
                  >
                    Images
                  </button>
                </div>
              </div>

              {colViewMode === 'image' && (
                <div className="input-group" style={{ flex: '0 0 auto', minWidth: '160px' }}>
                  <span className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Card Size</span>
                    <span style={{ color: 'var(--color-standard)', fontWeight: 'bold' }}>{cardSize}px</span>
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', height: '38px', padding: '0 4px' }}>
                    <input
                      type="range"
                      min="120"
                      max="350"
                      value={cardSize}
                      onChange={(e) => setCardSize(parseInt(e.target.value, 10))}
                      style={{
                        width: '100%',
                        cursor: 'pointer',
                        accentColor: 'var(--color-standard)',
                      }}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Empty Collection Warning */}
            {collection.length === 0 && (
              <div className="state-container">
                <h3 className="state-title">Your Collection is Empty</h3>
                <p className="state-description" style={{ marginBottom: '16px' }}>
                  There are no cards in your collection. Find some competitive card options on the search tab and increment your inventory values.
                </p>
                <button
                  type="button"
                  className="backup-alert-action"
                  style={{ background: 'var(--color-standard)', float: 'none' }}
                  onClick={() => setActiveTab('search')}
                >
                  Start Adding Cards
                </button>
              </div>
            )}

            {collection.length > 0 && getFilteredCollection().length === 0 && (
              <div className="state-container">
                <h3 className="state-title">No local matches</h3>
                <p className="state-description">
                  None of your owned cards match the current filter inputs. Adjust spelling or clear format toggles.
                </p>
              </div>
            )}

            {/* List renders */}
            {collection.length > 0 && getFilteredCollection().length > 0 && (() => {
              const sortedCollectionItems = getFilteredCollection().sort((a, b) => {
                const nameCompare = a.name.localeCompare(b.name);
                if (nameCompare !== 0) return nameCompare;

                const dateA = a.releaseDate || '';
                const dateB = b.releaseDate || '';
                const dateCompare = dateB.localeCompare(dateA);
                if (dateCompare !== 0) return dateCompare;

                const numA = parseInt(a.number, 10) || 0;
                const numB = parseInt(b.number, 10) || 0;
                return numA - numB;
              });

              return (
                <>
                  {/* 1. TEXT-FIRST VIEW */}
                  {colViewMode === 'text' ? (
                    <div className="accordion-group" style={{ padding: '8px' }}>
                      <table className="flat-table">
                        <thead>
                          <tr>
                            <th>Card Name</th>
                            <th>Set Name</th>
                            <th>Number</th>
                            <th>Regulation</th>
                            <th>Format Legality</th>
                            <th>Finish Variant</th>
                            <th>Quantity Owned</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sortedCollectionItems.map((item) => (
                            <tr key={item.id}>
                              <td className="printing-name-cell">{item.name}</td>
                              <td>{item.setName}</td>
                              <td>#{item.number}</td>
                              <td>{CARD_REGULATION_MARK_OVERRIDES[item.cardId] || item.regulationMark || 'None'}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  {isCardFormatLegal(item.legalities, 'standard', item.name, item.regulationMark, item.cardId) && (
                                    <span className="badge badge-standard" style={{ fontSize: '0.65rem' }}>Standard</span>
                                  )}
                                  {!isCardFormatLegal(item.legalities, 'standard', item.name, item.regulationMark, item.cardId) &&
                                   isCardFormatLegal(item.legalities, 'expanded', item.name, item.regulationMark, item.cardId) && (
                                    <span className="badge badge-expanded" style={{ fontSize: '0.65rem' }}>Expanded</span>
                                  )}
                                </div>
                              </td>
                              <td className="variant-name" style={{ color: 'var(--text-secondary)' }}>
                                {formatFinishName(item.finishType)}
                              </td>
                              <td className="stat-value" style={{ fontSize: '0.95rem' }}>{item.quantity}</td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    className="mutator-btn btn-remove"
                                    onClick={() => handleRemoveCard(item.cardId, item.finishType)}
                                  >
                                    -
                                  </button>
                                  <button
                                    type="button"
                                    className="mutator-btn btn-add"
                                    onClick={async () => {
                                      const cardPayload: PokemonCard = {
                                        id: item.cardId,
                                        name: item.name,
                                        supertype: item.supertype || '',
                                        number: item.number,
                                        set: {
                                          id: item.setId,
                                          name: item.setName,
                                          series: '',
                                          printedTotal: 0,
                                          total: 0,
                                          images: { symbol: '', logo: '' },
                                        },
                                        images: { small: item.imageSmall, large: item.imageLarge },
                                        legalities: item.legalities,
                                        regulationMark: item.regulationMark,
                                      };
                                      await handleAddCard(cardPayload, item.finishType);
                                    }}
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    
                    /* 2. IMAGE GRID VIEW */
                    <div className="image-results-grid" style={{ padding: '8px', gridTemplateColumns: `repeat(auto-fill, minmax(${cardSize}px, 1fr))` }}>
                      {sortedCollectionItems.map((item) => {
                        // Calculate dynamic proportional style values based on cardSize
                        const scale = cardSize / 220;
                        const panePadding = `${Math.max(6, Math.min(16, scale * 14))}px`;
                        const paneGap = `${Math.max(4, Math.min(12, scale * 10))}px`;
                        const controlGap = `${Math.max(3, Math.min(8, scale * 6))}px`;
                        const pillPadding = `${Math.max(2, Math.min(8, scale * 4))}px ${Math.max(4, Math.min(12, scale * 8))}px`;
                        const fontSizeVariant = `${Math.max(0.52, Math.min(0.82, scale * 0.68))}rem`;
                        const fontSizeQty = `${Math.max(0.6, Math.min(0.9, scale * 0.78))}rem`;
                        const btnSize = `${Math.max(15, Math.min(24, scale * 20))}px`;
                        const btnFontSize = `${Math.max(0.6, Math.min(0.9, scale * 0.75))}rem`;
                        const badgeSize = `${Math.max(14, Math.min(22, scale * 18))}px`;
                        const titleFontSize = `${Math.max(0.7, Math.min(1.05, scale * 0.95))}rem`;
                        const metaFontSize = `${Math.max(0.55, Math.min(0.8, scale * 0.75))}rem`;
                        const badgePadding = `${Math.max(1, Math.min(3, scale * 2))}px ${Math.max(2, Math.min(6, scale * 4))}px`;
                        const badgeFontSize = `${Math.max(0.5, Math.min(0.7, scale * 0.65))}rem`;

                        return (
                          <div key={item.id} className="image-card">
                            <div className="card-img-container">
                              <img
                                src={item.imageSmall}
                                className="card-img"
                                alt={item.name}
                                loading="lazy"
                              />
                            </div>
                            <div className="card-info-pane" style={{ padding: panePadding, gap: paneGap }}>
                              <div className="card-info-text">
                                <span className="card-img-title" style={{ fontSize: titleFontSize }}>{item.name}</span>
                                <span className="card-img-meta" style={{ fontSize: metaFontSize }}>
                                  {item.setName} • #{item.number}
                                </span>
                                <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                                  <span className="badge badge-unlimited" style={{ fontSize: badgeFontSize, padding: badgePadding }}>
                                    Mark: {CARD_REGULATION_MARK_OVERRIDES[item.cardId] || item.regulationMark || 'None'}
                                  </span>
                                  {isCardFormatLegal(item.legalities, 'standard', item.name, item.regulationMark, item.cardId) && (
                                    <span className="badge badge-standard" style={{ fontSize: badgeFontSize, padding: badgePadding }}>Std</span>
                                  )}
                                  {!isCardFormatLegal(item.legalities, 'standard', item.name, item.regulationMark, item.cardId) &&
                                   isCardFormatLegal(item.legalities, 'expanded', item.name, item.regulationMark, item.cardId) && (
                                    <span className="badge badge-expanded" style={{ fontSize: badgeFontSize, padding: badgePadding }}>Exp</span>
                                  )}
                                </div>
                              </div>
                              <div className="controls-container" style={{ width: '100%', flexDirection: 'column', alignItems: 'stretch', gap: controlGap }}>
                                <div className="variant-control-pill" style={{ justifyContent: 'space-between', padding: pillPadding }}>
                                  <span className="variant-name" style={{ fontSize: fontSizeVariant, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }} title={formatFinishName(item.finishType)}>
                                    {formatFinishName(item.finishType)}
                                  </span>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <button
                                      type="button"
                                      className="mutator-btn btn-remove"
                                      onClick={() => handleRemoveCard(item.cardId, item.finishType)}
                                      style={{ width: btnSize, height: btnSize, fontSize: btnFontSize }}
                                    >
                                      -
                                    </button>
                                    <span className="owned-badge-count owned-active" style={{ minWidth: badgeSize, height: badgeSize, fontSize: fontSizeQty }}>
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      className="mutator-btn btn-add"
                                      onClick={async () => {
                                        const cardPayload: PokemonCard = {
                                          id: item.cardId,
                                          name: item.name,
                                          supertype: item.supertype || '',
                                          number: item.number,
                                          set: {
                                            id: item.setId,
                                            name: item.setName,
                                            series: '',
                                            printedTotal: 0,
                                            total: 0,
                                            images: { symbol: '', logo: '' },
                                          },
                                          images: { small: item.imageSmall, large: item.imageLarge },
                                          legalities: item.legalities,
                                          regulationMark: item.regulationMark,
                                        };
                                        await handleAddCard(cardPayload, item.finishType);
                                      }}
                                      style={{ width: btnSize, height: btnSize, fontSize: btnFontSize }}
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* ==========================================
           TAB: BACKUP & SETTINGS
           ========================================== */}
        {activeTab === 'settings' && (
          <div id="tab-content-backup" className="settings-grid">
            
            {/* Left Box: Backup Status & Download */}
            <div className="settings-card">
              <h3 className="settings-card-title">Collection Safeguards</h3>
              
              <div className="settings-meta-item">
                <span>Unique Card Variants:</span>
                <span>{uniqueCardVariations}</span>
              </div>
              
              <div className="settings-meta-item">
                <span>Total Quantity:</span>
                <span>{totalOwnedCards}</span>
              </div>

              <div className="settings-meta-item">
                <span>Changes Since Last Export:</span>
                <span className={changesSinceBackup >= BACKUP_WARNING_THRESHOLD ? 'accent-danger' : 'accent-success'}>
                  {changesSinceBackup} modifications
                </span>
              </div>

              <div className="settings-meta-item">
                <span>Last Export Date:</span>
                <span>
                  {lastBackupAt
                    ? new Date(lastBackupAt).toLocaleString()
                    : 'Never exported'}
                </span>
              </div>

              <button
                type="button"
                className="primary-action-btn btn-green"
                style={{ marginTop: 'auto' }}
                onClick={handleExportBackup}
              >
                Export JSON Backup
              </button>
            </div>

            {/* Middle Box: Backup File Restore / Import */}
            <div className="settings-card">
              <h3 className="settings-card-title">Import & Restore</h3>
              
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Upload a verified backup JSON file. Choose to either merge with your local list or completely overwrite it.
              </p>

              {/* Drag drop zone mock */}
              {!importSummary ? (
                <div className="drag-drop-zone" onClick={triggerFileInput}>
                  <span className="import-icon">📥</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Click to choose backup file</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Requires compatible .json schema
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="file-input"
                    accept=".json"
                    onChange={handleFileSelect}
                  />
                </div>
              ) : (
                <div className="import-wizard">
                  <div className="wizard-title">Backup Found!</div>
                  
                  {importSummary.isValid ? (
                    <div className="validation-box valid">
                      ✔ Schema compatible. Contains <strong>{importSummary.itemCount} items</strong>.
                    </div>
                  ) : (
                    <div className="validation-box invalid">
                      ✘ Compatibility check failed:
                      <ul style={{ paddingLeft: '16px', marginTop: '4px' }}>
                        {importSummary.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {importSummary.isValid && (
                    <>
                      <span className="input-label" style={{ marginTop: '4px' }}>Import Type</span>
                      <div className="wizard-options">
                        <div
                          className={`wizard-option-row ${importType === 'merge' ? 'selected' : ''}`}
                          onClick={() => setImportType('merge')}
                        >
                          <input
                            type="radio"
                            className="wizard-radio"
                            checked={importType === 'merge'}
                            onChange={() => setImportType('merge')}
                          />
                          <div className="wizard-option-text">
                            <span className="wizard-option-label">Merge Backup</span>
                            <span className="wizard-option-desc">
                              Combine quantities of duplicate cards and append new variants. High-safety.
                            </span>
                          </div>
                        </div>

                        <div
                          className={`wizard-option-row ${importType === 'replace' ? 'selected' : ''}`}
                          onClick={() => setImportType('replace')}
                        >
                          <input
                            type="radio"
                            className="wizard-radio"
                            checked={importType === 'replace'}
                            onChange={() => setImportType('replace')}
                          />
                          <div className="wizard-option-text">
                            <span className="wizard-option-label" style={{ color: 'var(--color-danger)' }}>
                              Replace Local Database
                            </span>
                            <span className="wizard-option-desc">
                              Clear browser collection first, then import these records. Wipes current data.
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <button
                          type="button"
                          className="primary-action-btn btn-outline"
                          onClick={() => setImportSummary(null)}
                          style={{ padding: '8px' }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="primary-action-btn btn-blue"
                          onClick={handleApplyImport}
                          style={{ padding: '8px' }}
                        >
                          Apply Restore
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Confirmation and info banner */}
              {importMessage && (
                <div
                  className="validation-box"
                  style={{
                    backgroundColor: importMessage.type === 'success' ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
                    border: `1px solid ${importMessage.type === 'success' ? 'var(--color-success)' : 'var(--color-danger)'}`,
                    color: importMessage.type === 'success' ? 'var(--color-success)' : 'var(--color-danger)',
                    marginTop: '8px',
                  }}
                >
                  {importMessage.text}
                </div>
              )}
            </div>

            {/* Right Box: Developer Settings & Keys */}
            <div className="settings-card">
              <h3 className="settings-card-title">System Settings</h3>
              
              <div className="input-group">
                <label className="input-label" htmlFor="api-key-input">
                  Optional Pokémon TCG API Key
                </label>
                <div style={{ fontSize: '0.82rem', color: apiKey ? 'var(--color-success)' : 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>
                  {apiKey ? '🔑 Custom API Key Active' : '🔓 Public Default Mode (Rate Limits Apply)'}
                </div>
                <input
                  id="api-key-input"
                  className="search-input"
                  type="password"
                  placeholder="Enter key to avoid public rate-limiting..."
                  value={settingsApiKey}
                  onChange={(e) => setSettingsApiKey(e.target.value)}
                />
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  The API key remains safely stored strictly in your browser local-storage. It is never transmitted externally.
                </p>
                <button
                  type="button"
                  className="primary-action-btn btn-blue"
                  style={{ padding: '8px', marginTop: '4px' }}
                  onClick={handleSaveApiKey}
                >
                  Save API Key
                </button>
              </div>

              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <span className="input-label">Dev Utilities</span>
                <button
                  type="button"
                  className="primary-action-btn btn-outline"
                  onClick={handleClearCache}
                >
                  Clear Session Caches
                </button>
              </div>
            </div>

          </div>
        )}

      </main>
    </>
  );
}

export default App;
