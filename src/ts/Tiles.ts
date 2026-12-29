import { createDivElement } from './framework/utils';

// Slots printed on img/market.jpg, locations `pool-1` … `pool-6` — see Tiles::fillPool
const MARKET_SLOT_COUNT = 6;

/**
 * Market slot (1-based) of a tile located in `pool-<n>`, null when it is not in the market.
 */
function getPoolSlot(tile: SanctuaryTile): number | null {
  if (!tile.location?.startsWith('pool-')) {
    return null;
  }

  const slot = Number(tile.location.split('-')[1]);
  return Number.isInteger(slot) && slot >= 1 && slot <= MARKET_SLOT_COUNT ? slot : null;
}

function getTileType(tileId: string): string {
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
    default:
      return 'unknown';
  }
}

/**
 * Tile names are not sent by the server: they are derived from the tile id,
 * eg B101_OutbackArea_N => Outback Area.
 */
function getTileName(tile: SanctuaryTile): string {
  const parts = tile.id.split('_');
  if (parts.length > 1) {
    parts.shift(); // numbering prefix, eg A001
  }
  if (parts.length > 1 && /^[MFN]$/.test(parts[parts.length - 1])) {
    parts.pop(); // gender suffix
  }

  return parts
    .join(' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim();
}

// TODO: populate with effect descriptions for each tile ID
const TILE_EFFECTS: Record<string, string> = {
  A001_Lion_M: 'Predator · Africa. Place in a Rock enclosure of size 3 or more.',
  A002_Lion_F: 'Predator · Africa. Place in a Rock enclosure of size 3 or more.',
  B101_OutbackArea_N: 'Australian themed area. Provides 2 Rock habitat cells for Australian animals.',
  P071_Hydrologist_N: 'Expert. Immediate: gain 3 Water habitat cells on your map.',
};

function buildTileTooltipHtml(tile: SanctuaryTile): string {
  const tileType = getTileType(tile.id);
  const tileName = getTileName(tile);
  const effect = TILE_EFFECTS[tile.id] ?? _('Effect coming soon');
  return `<div class="tile-tooltip">
      <div class="tile-tooltip-image tile-${tileType}" data-id="${tile.id}"></div>
      <div class="tile-tooltip-info">
        <div class="tile-tooltip-name">${tileName}</div>
        <div class="tile-tooltip-type">${tileType}</div>
        <div class="tile-tooltip-effect">${effect}</div>
      </div>
    </div>`;
}

/**
 * Create a standard tile element (hex) with image background and type class.
 * Used for hand tiles, pool tiles, and can be adapted for map cells.
 */
function createTileNode(id: string, tile: SanctuaryTile): HTMLElement {
  const tileType = getTileType(tile.id);
  const node = createDivElement(id, `tile tile-${tileType}`, {
    id: tile.id,
    tileId: tile.id,
  });
  node.title = getTileName(tile);
  return node;
}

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
      slotsHtml += `<div class="pool-slot-strength" data-slot="${i}">${i}</div>`;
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

  /**
   * Market slot (1-based) of a tile located in `pool-<n>`, null when it is not in the market.
   */
  static getPoolSlot(tile: SanctuaryTile): number | null {
    return getPoolSlot(tile);
  }

  /**
   * Get tile type from its ID prefix.
   */
  static getTileType(tileId: string): string {
    return getTileType(tileId);
  }

  /**
   * Get display name from tile ID (eg B101_OutbackArea_N => Outback Area).
   */
  static getTileName(tile: SanctuaryTile): string {
    return getTileName(tile);
  }

  /**
   * Create a standard tile DOM element (hex) with image background and type class.
   * Used for hand tiles, pool tiles, and can be adapted for map cells.
   */
  static createTileNode(id: string, tile: SanctuaryTile): HTMLElement {
    return createTileNode(id, tile);
  }

  /**
   * Build HTML for tile tooltip.
   */
  static buildTileTooltipHtml(tile: SanctuaryTile): string {
    return buildTileTooltipHtml(tile);
  }

  /**
   * Get tile node from pool or hand by tile ID.
   */
  static getTileNode(tileId: string): HTMLElement | null {
    return document.getElementById(`tile-${tileId}`);
  }

  /**
   * Get pool tile node by tile ID.
   */
  static getPoolTileNode(tileId: string): HTMLElement | null {
    return this.getTileNode(tileId);
  }

  /**
   * Get hand tile node by tile ID.
   */
  static getHandTileNode(tileId: string): HTMLElement | null {
    return this.getTileNode(tileId);
  }

  /**
   * Setup a tile on a board cell. Styles the cell to represent the tile.
   */
  static setupTileOnBoard(
    cell: HTMLElement,
    tile: SanctuaryTile,
    addTooltip: (element: HTMLElement, html: string) => void
  ): void {
    const tileType = this.getTileType(tile.id);
    cell.classList.add('has-tile', `tile-${tileType}`);
    cell.dataset.id = tile.id;
    cell.innerText = '';
    addTooltip(cell, this.buildTileTooltipHtml(tile));
  }

  /**
   * Clear a tile from a board cell.
   */
  static clearTileFromBoard(cell: HTMLElement): void {
    cell.classList.remove('has-tile', 'tile-animal', 'tile-building', 'tile-project', 'tile-open-area', 'tile-unknown');
    delete cell.dataset.id;
  }

  /**
   * Create a hand tile DOM element.
   */
  static createHandTile(tile: SanctuaryTile): HTMLElement {
    return this.createTileNode(`tile-${tile.id}`, tile);
  }

  /**
   * Replace the content of a hand container with the given tiles.
   */
  static setHand(
    handContainer: HTMLElement | null,
    tiles: SanctuaryTile[],
    addTooltip: (element: HTMLElement, html: string) => void
  ): void {
    if (!handContainer) {
      return;
    }

    handContainer.innerHTML = '';
    for (const tile of tiles) {
      const node = this.createHandTile(tile);
      handContainer.appendChild(node);
      addTooltip(node, this.buildTileTooltipHtml(tile));
    }
  }

  /**
   * Append tiles to a hand container.
   */
  static addTilesToHand(
    handContainer: HTMLElement | null,
    tiles: SanctuaryTile[],
    addTooltip: (element: HTMLElement, html: string) => void
  ): void {
    if (!handContainer) {
      return;
    }

    for (const tile of tiles) {
      const node = this.createHandTile(tile);
      handContainer.appendChild(node);
      addTooltip(node, this.buildTileTooltipHtml(tile));
    }
  }

  /**
   * Remove tiles from pool by their IDs.
   */
  static removePoolTiles(tileIds: string[]): void {
    for (const tileId of tileIds) {
      this.getPoolTileNode(tileId)?.remove();
    }
  }

  /**
   * Get IDs of all tiles in a hand container.
   */
  static getHandTileIds(handContainer: HTMLElement | null): string[] {
    if (!handContainer) {
      return [];
    }

    return Array.from(handContainer.children).map((node) => (node as HTMLElement).dataset.id);
  }

  /**
   * Remove tiles from a hand by their IDs (for a specific player's hand).
   */
  static removeHandTiles(playerId: string | number, tileIds: string[]): void {
    const handContainer = document.getElementById(`hand-tiles-${playerId}`);
    if (!handContainer) {
      return;
    }

    for (const tileId of tileIds) {
      this.getHandTileNode(tileId)?.remove();
    }
  }

  /**
   * Remove tiles from a hand container by their IDs (for a specific container).
   */
  static removeHandTilesFromContainer(handContainerId: string, tileIds: string[]): void {
    const handContainer = document.getElementById(handContainerId);
    if (!handContainer) {
      return;
    }

    for (const tileId of tileIds) {
      this.getHandTileNode(tileId)?.remove();
    }
  }

  /**
   * Move tiles from pool to hand with animation.
   * Returns tiles that were successfully moved.
   */
  static async takeTilesFromPool(
    tiles: SanctuaryTile[],
    handContainerId: string | null,
    slideFn: (from: string, to: string, options?: { destroy: boolean }) => Promise<void>,
    playerBoardId?: string
  ): Promise<SanctuaryTile[]> {
    const movedTiles: SanctuaryTile[] = [];
    const handContainer = handContainerId ? document.getElementById(handContainerId) : null;

    for (const tile of tiles) {
      if (!this.getPoolTileNode(tile.id)) {
        continue;
      }

      if (!handContainer) {
        // Opponent: send tile towards player panel
        if (playerBoardId) {
          await slideFn(`tile-${tile.id}`, playerBoardId, { destroy: true });
        }
        continue;
      }

      await slideFn(`tile-${tile.id}`, handContainer.id);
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
  static async slideTileFromTopBar(
    tile: SanctuaryTile,
    cell: HTMLElement,
    slideFn: (from: string, to: string, options?: { destroy: boolean }) => Promise<void>
  ): Promise<void> {
    const origin = this.getTopBarPosition();
    const flyingNode = this.createTileNode(`tile-${tile.id}`, tile);
    flyingNode.style.position = 'fixed';
    flyingNode.style.zIndex = '1000';
    flyingNode.style.top = `${origin.top}px`;
    document.body.appendChild(flyingNode);
    flyingNode.style.left = `${origin.centerX - flyingNode.offsetWidth / 2}px`;

    await slideFn(flyingNode.id, cell.id, { destroy: true });
  }

  /**
   * Play a tile from hand to a board cell.
   * Returns true if tile was successfully played.
   */
  static async playTileFromHand(
    tile: SanctuaryTile,
    playerId: string | number,
    slideFn: (from: string, to: string, options?: { destroy: boolean }) => Promise<void>,
    slideFromTopBarFn: (tile: SanctuaryTile, cell: HTMLElement) => Promise<void>,
    addTooltip: (element: HTMLElement, html: string) => void
  ): Promise<boolean> {
    if (!tile) {
      return false;
    }

    const cell = this.getMapCellNode(playerId, tile.x, tile.y);
    if (cell) {
      const handNode = this.getHandTileNode(tile.id);
      await (handNode ? slideFn(handNode.id, cell.id, { destroy: true }) : slideFromTopBarFn(tile, cell));
    }

    this.removeHandTiles(playerId, [tile.id]);
    this.setTileOnBoard(playerId, tile, addTooltip);

    return true;
  }

  /**
   * Remove a tile from the board.
   */
  static removeTileFromBoard(playerId: string | number, tileId: string): void {
    const cell = document.querySelector(`#zoo-board-${playerId} .zoo-map-cell[data-id='${tileId}']`) as HTMLElement | null;
    if (!cell) {
      return;
    }

    this.clearMapCell(playerId, Number(cell.dataset.x), Number(cell.dataset.y));
  }

  /**
   * Setup a tile on a player's board at its coordinates.
   */
  static setTileOnBoard(
    playerId: string | number,
    tile: SanctuaryTile,
    addTooltip: (element: HTMLElement, html: string) => void
  ): void {
    const cell = this.getMapCellNode(playerId, tile.x, tile.y);
    if (!cell) {
      return;
    }

    this.setupTileOnBoard(cell, tile, addTooltip);
  }

  /**
   * Setup all board tiles for a player.
   */
  static setBoardTiles(
    playerId: string | number,
    tiles: SanctuaryTile[],
    addTooltip: (element: HTMLElement, html: string) => void
  ): void {
    const playerTiles = tiles.filter((tile) => tile.location === 'board' && `${tile.pId}` === `${playerId}`);

    for (const tile of playerTiles) {
      this.setTileOnBoard(playerId, tile, addTooltip);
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

  /**
   * Get hand count increment for a player.
   */
  static incHandCount(playerId: string | number, delta: number): void {
    // This is now handled by the game state, not by Tiles
    // The actual counter update is managed by the Players class
    // This method is kept for compatibility with notifications
  }

  /**
   * Setup tiles in the market pool.
   */
  static setTilePool(
    tiles: SanctuaryTile[],
    getSlotNode: (slot: number) => HTMLElement | null,
    addTooltip: (element: HTMLElement, html: string) => void,
    marketSlotCount: number = this.MARKET_SLOT_COUNT
  ): void {
    for (let slot = 1; slot <= marketSlotCount; slot++) {
      const slotNode = getSlotNode(slot);
      if (slotNode) {
        slotNode.innerHTML = '';
      }
    }

    for (const tile of tiles) {
      const slot = this.getPoolSlot(tile);
      const slotNode = slot === null ? null : getSlotNode(slot);
      if (!slotNode) {
        continue;
      }

      const node = this.createTileNode(`tile-${tile.id}`, tile);
      slotNode.appendChild(node);
      addTooltip(node, this.buildTileTooltipHtml(tile));
    }
  }
}
