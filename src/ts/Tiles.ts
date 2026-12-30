import { addCustomTooltip, createDivElement, slide } from './framework/utils';
import { onClick } from './framework/event';
import { TILES_DATA } from './tileDatas';
import { formatIcon } from './format';

// Slots printed on img/market.jpg, locations `pool-1` … `pool-6` — see Tiles::fillPool
const MARKET_SLOT_COUNT = 6;

// TODO: populate with effect descriptions for each tile ID
const TILE_EFFECTS: Record<string, string> = {
  A001_Lion_M: 'Predator · Africa. Place in a Rock enclosure of size 3 or more.',
  A002_Lion_F: 'Predator · Africa. Place in a Rock enclosure of size 3 or more.',
  B101_OutbackArea_N: 'Australian themed area. Provides 2 Rock habitat cells for Australian animals.',
  P071_Hydrologist_N: 'Expert. Immediate: gain 3 Water habitat cells on your map.',
};

/**
 * Tile pool layout orientation type.
 */
export type TilePoolLayout = 'horizontal' | 'vertical';

export class Tiles {
  static readonly MARKET_SLOT_COUNT = MARKET_SLOT_COUNT;

  /**
   * Create the tile pool DOM structure with the specified layout.
   * @param layout - 'horizontal' or 'vertical' layout
   */
  static createTilePool(): void {
    const poolWrapper = document.getElementById('tiles-pool-container');
    const poolNode = createDivElement('tile-pool', 'sanctuary-tile-pool');
    let slotsHtml = '';
    for (let i = 1; i <= MARKET_SLOT_COUNT; i++) {
      slotsHtml += `<div id="pool-slot-${i}" class="pool-slot" data-slot="${i}"></div>`;
      slotsHtml += `<div class="pool-slot-strength" data-slot="${i}">${formatIcon('strength', i)}</div>`;
    }
    poolNode.insertAdjacentHTML('beforeend', slotsHtml);
    poolWrapper.appendChild(poolNode);
  }

  /**
   * Set the tile pool layout orientation.
   * @param layout - 'horizontal' or 'vertical' layout
   */
  static setTilePoolLayout(layout: TilePoolLayout): void {
    const wrapper = document.querySelector('.sanctuary-tile-pool-wrapper');
    if (!wrapper) {
      return;
    }

    // Remove existing layout classes
    wrapper.classList.remove('tile-pool-layout-horizontal', 'tile-pool-layout-vertical');

    // Add the new layout class
    wrapper.classList.add(`tile-pool-layout-${layout}`);
  }

  /**
   * Get the current tile pool layout.
   * @returns The current layout ('horizontal' or 'vertical')
   */
  static getTilePoolLayout(): TilePoolLayout {
    const wrapper = document.querySelector('.sanctuary-tile-pool-wrapper') as HTMLElement | null;
    if (!wrapper) {
      return 'horizontal';
    }

    if (wrapper.classList.contains('tile-pool-layout-vertical')) {
      return 'vertical';
    }
    return 'horizontal';
  }

  /**
   * Toggle between horizontal and vertical layout.
   * @returns The new layout
   */
  static toggleTilePoolLayout(): TilePoolLayout {
    const currentLayout = this.getTilePoolLayout();
    const newLayout = currentLayout === 'horizontal' ? 'vertical' : 'horizontal';
    this.setTilePoolLayout(newLayout);
    return newLayout;
  }

  static getPoolSlot(tile: SanctuaryTile): number | null {
    if (!tile.location?.startsWith('pool-')) {
      return null;
    }

    const slot = Number(tile.location.split('-')[1]);
    return Number.isInteger(slot) && slot >= 1 && slot <= MARKET_SLOT_COUNT ? slot : null;
  }

  static getTileType(tileId: string): string {
    const prefix = tileId.charAt(0).toUpperCase();
    switch (prefix) {
      case 'A':
        return 'animal';
      case 'B':
        return 'building';
      case 'P':
        return 'project';
      case 'O':
        return 'open-area';
      case 'S':
        return 'starting';
      default:
        return 'unknown';
    }
  }

  /**
   * Get display name from tile ID using TILES_DATA or fallback to derived name.
   */
  static getTileName(tile: SanctuaryTile): string {
    const tileType = this.getTileType(tile.id);
    if (tileType == 'open-area') return _('Open Area');
    if (tileType == 'starting') return _('Starting tile');

    // Try to get name from TILES_DATA
    const tileData = TILES_DATA[tile.id];
    if (tileData && tileData.name) {
      return _(tileData.name);
    }

    // Fallback to derived name from ID (eg B101_OutbackArea_N => Outback Area)
    const parts = tile.id.split('_');
    if (parts.length > 1) {
      parts.shift(); // Remove numbering prefix, eg A001
    }
    if (parts.length > 1 && /^[MFN]$/.test(parts[parts.length - 1])) {
      parts.pop(); // Remove gender suffix
    }

    return parts
      .join(' ')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .trim();
  }

  static buildTileHtml(tile: SanctuaryTile, prefix: string = ''): string {
    const tileType = this.getTileType(tile.id);
    const tileName = this.getTileName(tile);

    return `<div id="tile-${prefix + tile.id}" class="tile tile-${tileType}" data-id="${tile.id}" data-tile-id="${tile.id}" title="${tileName}">
      <div class="tile-inner">
        <div class="tile-image tile-${tileType}" data-id="${tile.id}"></div>
        <div class="tile-name">${tileName}</div>
      </div>
    </div>`;
  }

  static buildTileTooltipHtml(tile: SanctuaryTile): string {
    const tileType = this.getTileType(tile.id);
    const tileName = this.getTileName(tile);

    // Try to get appeal/description from TILES_DATA
    const tileData = TILES_DATA[tile.id];
    let appealText = '';
    let effectText = TILE_EFFECTS[tile.id] ?? '';

    if (tileData) {
      // Use appeal if it's a simple number
      if (typeof tileData.appeal === 'number') {
        appealText = `${_('Appeal')}: ${tileData.appeal}`;
      } else if (typeof tileData.appeal === 'string') {
        appealText = tileData.appeal;
      }

      // Use effect array if available
      if (tileData.effect && tileData.effect.length > 0) {
        effectText = tileData.effect.join(', ');
      }
    }

    // Fallback for effect
    if (!effectText && !appealText) {
      effectText = _('Effect coming soon');
    }

    // Build the tooltip content
    const tooltipContent = effectText ? `<div class="tile-tooltip-effect">${effectText}</div>` : '';
    const appealContent = appealText && effectText ? `<div class="tile-tooltip-appeal">${appealText}</div>` : '';

    return `<div class="tile-tooltip">
      <div class="tile-tooltip-tile">${this.buildTileHtml(tile, 'prefix-')}</div>
      <div class="tile-tooltip-info">
        <div class="tile-tooltip-name">${tileName}</div>
        <div class="tile-tooltip-type">${tileType}</div>
        ${appealContent}
        ${tooltipContent}
      </div>
    </div>`;
  }

  /**
   * Get the appropriate container for a tile based on its location.
   */
  static getTileContainer(tile: SanctuaryTile): HTMLElement | null {
    if (tile.location === 'board') {
      return this.getMapCellNode(tile.pId, tile.x, tile.y);
    }

    const slot = this.getPoolSlot(tile);
    if (slot !== null) {
      return this.getPoolSlotNode(slot);
    }

    return $('tiles-default-container');
  }

  /**
   * Add a tile to a container and register its tooltip.
   * If container is not provided, automatically determines the correct container.
   */
  static addTile(tile: SanctuaryTile, container?: HTMLElement): HTMLElement | null {
    const targetContainer = container ?? this.getTileContainer(tile);
    targetContainer.insertAdjacentHTML('beforeend', this.buildTileHtml(tile));
    const node = this.getTile(tile.id);
    addCustomTooltip(node, this.buildTileTooltipHtml(tile));
    return node;
  }

  /**
   * Get a tile's current DOM element by tile data or ID.
   */
  static getTile(tileId: string): HTMLElement | null {
    return document.getElementById(`tile-${tileId}`);
  }

  /**
   * Clear a tile from a board cell.
   */
  static clearTileFromBoard(cell: HTMLElement): void {
    cell.replaceChildren();
  }

  /**
   * Get a player's hand container.
   */
  private static getHandContainer(playerId: string | number): HTMLElement | null {
    return document.getElementById(`hand-tiles-${playerId}`);
  }

  /**
   * Replace a player's hand with the given tiles.
   */
  static setHand(playerId: string | number, tiles: SanctuaryTile[]): void {
    const handContainer = this.getHandContainer(playerId);
    if (!handContainer) {
      return;
    }

    handContainer.innerHTML = '';
    for (const tile of tiles) {
      this.addTile(tile, handContainer);
    }
  }

  /**
   * Append tiles to a player's hand.
   */
  static addTilesToHand(playerId: string | number, tiles: SanctuaryTile[]): void {
    const handContainer = this.getHandContainer(playerId);
    if (!handContainer) {
      return;
    }

    for (const tile of tiles) {
      this.addTile(tile, handContainer);
    }
  }

  /**
   * Remove tiles from pool by their IDs.
   */
  static removePoolTiles(tileIds: string[]): void {
    for (const tileId of tileIds) {
      this.getTile(tileId)?.remove();
    }
  }

  /**
   * Get IDs of all tiles in a hand container.
   */
  static getHandTileIds(playerId: string | number): string[] {
    const handContainer = this.getHandContainer(playerId);
    if (!handContainer) {
      return [];
    }

    return Array.from(handContainer.children).map((node) => (node as HTMLElement).dataset.id);
  }

  /**
   * Remove tiles from a hand by their IDs (for a specific player's hand).
   */
  static removeHandTiles(playerId: string | number, tileIds: string[]): void {
    const handContainer = this.getHandContainer(playerId);
    if (!handContainer) {
      return;
    }

    for (const tileId of tileIds) {
      this.getTile(tileId)?.remove();
    }
  }

  /**
   * Move tiles from pool to hand with animation.
   * Returns tiles that were successfully moved.
   */
  static async takeTilesFromPool(
    tiles: SanctuaryTile[],
    playerId: string | number,
    playerBoardId?: string
  ): Promise<SanctuaryTile[]> {
    const movedTiles: SanctuaryTile[] = [];
    const handContainer = this.getHandContainer(playerId);

    for (const tile of tiles) {
      if (!this.getTile(tile.id)) {
        continue;
      }

      if (!handContainer) {
        // Opponent: send tile towards player panel
        if (playerBoardId) {
          await slide(`tile-${tile.id}`, playerBoardId, { destroy: true });
        }
        continue;
      }

      await slide(`tile-${tile.id}`, handContainer.id);
      movedTiles.push(tile);
    }

    return movedTiles;
  }

  /**
   * Get the screen position for flying tiles (from top bar).
   */
  static getTopBarPosition(): { centerX: number; top: number } {
    for (const id of ['pagemaintitletext', 'maintitlebar_content', 'page-title']) {
      const rect = document.getElementById(id)?.getBoundingClientRect();
      if (rect?.width) {
        return { centerX: rect.left + rect.width / 2, top: rect.top };
      }
    }

    return { centerX: window.innerWidth / 2, top: 0 };
  }

  /**
   * Fly a tile from the top bar to a map cell.
   */
  static async slideTileFromTopBar(tile: SanctuaryTile, cell: HTMLElement): Promise<void> {
    const origin = this.getTopBarPosition();
    const flyingNode = this.addTile(tile, document.body);
    if (!flyingNode) {
      return;
    }
    flyingNode.style.position = 'fixed';
    flyingNode.style.zIndex = '1000';
    flyingNode.style.top = `${origin.top}px`;
    flyingNode.style.left = `${origin.centerX - flyingNode.offsetWidth / 2}px`;

    await slide(flyingNode.id, cell.id, { destroy: true });
  }

  /**
   * Play a tile from hand to a board cell.
   * Returns true if tile was successfully played.
   */
  static async playTileFromHand(tile: SanctuaryTile, playerId: string | number): Promise<boolean> {
    if (!tile) {
      return false;
    }

    const cell = this.getMapCellNode(playerId, tile.x, tile.y);
    if (cell) {
      const handNode = this.getTile(tile.id);
      await (handNode ? slide(handNode.id, cell.id, { destroy: true }) : this.slideTileFromTopBar(tile, cell));
    }

    this.removeHandTiles(playerId, [tile.id]);
    this.addTile(tile);

    return true;
  }

  /**
   * Remove a tile from the board.
   */
  static removeTileFromBoard(tileId: string): void {
    this.getTile(tileId)?.remove();
  }

  /**
   * Setup market and board tiles from the shared tile list.
   */
  static setupTiles(tiles: SanctuaryTile[]): void {
    for (const tile of tiles) {
      this.addTile(tile);
    }
  }

  static makeCellsSelectable(
    playerId: string | number,
    cells: SanctuaryCell[],
    callback: (location: string) => void,
    selectedLocation: string | null = null
  ): void {
    for (const cell of cells) {
      const node = this.getMapCellNode(playerId, cell.x, cell.y);
      if (!node) {
        continue;
      }

      const location = `${cell.x}_${cell.y}`;
      node.classList.toggle('selected', location === selectedLocation);
      onClick(node, () => callback(location));
    }
  }

  /**
   * Clear all tiles from a player's map.
   */
  static clearPlayerMap(playerId: string | number): void {
    const zooBoard = document.getElementById(`zoo-board-${playerId}`);
    if (!zooBoard) {
      return;
    }

    const cells = zooBoard.querySelectorAll('.zoo-map-cell');
    cells.forEach((node) => {
      const cell = node as HTMLElement;
      this.clearTileFromBoard(cell);
    });
  }

  /**
   * Get a pool slot node by its number.
   */
  static getPoolSlotNode(slot: number): HTMLElement | null {
    return document.getElementById(`pool-slot-${slot}`);
  }

  /**
   * Get a map cell node by player ID and coordinates.
   */
  static getMapCellNode(playerId: string | number, x: number, y: number): HTMLElement | null {
    return document.getElementById(`zoo-map-cell-${playerId}-${x}_${y}`);
  }

  /**
   * Clear a specific map cell.
   */
  static clearMapCell(playerId: string | number, x: number, y: number): void {
    const cell = this.getMapCellNode(playerId, x, y);
    if (!cell) return;
    this.clearTileFromBoard(cell);
  }
}
