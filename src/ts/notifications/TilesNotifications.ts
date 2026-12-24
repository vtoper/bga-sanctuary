import { players } from '../Players';
import { Tiles } from '../Tiles';
import { addCustomTooltip, slide } from '../framework/utils';

/**
 * Handlers for every tile-related notification sent by the PHP side.
 * The name after `notif_` must match the string passed to `$this->notify->all(...)`.
 */
export class TilesNotifications {
  bga: ExtendedBga;

  constructor(bga: ExtendedBga) {
    this.bga = bga;
  }

  // Tiles::fillPool — `pool` holds the whole market after sliding left and drawing
  async notif_fillPool(args) {
    Tiles.setTilePool(
      args.pool ?? [],
      Tiles.getPoolSlotNode.bind(Tiles),
      addCustomTooltip
    );
  }

  // TakeTile::actTakeTile — tiles slide from their market slot into the player's hand
  async notif_takeTiles(args) {
    await Tiles.takeTilesFromPool(
      args.cards ?? [],
      `hand-tiles-${args.player_id}`,
      slide,
      `player_board_${args.player_id}`
    );
    Tiles.incHandCount(args.player_id, (args.cards ?? []).length);
  }

  // Tiles::draw, public part — only the number of tiles is public
  async notif_drawTiles(args) {
    Tiles.incHandCount(args.player_id, args.n ?? 0);
  }

  // Tiles::draw, private part — the drawing player also gets the actual tiles
  async notif_pDrawCards(args) {
    const handTilesNode = document.getElementById(`hand-tiles-${args.player_id}`);
    Tiles.addTilesToHand(handTilesNode, args.cards ?? [], addCustomTooltip);
  }

  // Tiles::notificationDiscardCards, public part — only the number of tiles is public
  async notif_discardCards(args) {
    Tiles.incHandCount(args.player_id, -(args.n ?? 0));
  }

  // Tiles::notificationDiscardCards, private part — the discarding player gets the actual tiles
  async notif_pDiscardCards(args) {
    const tileIds = (args.cards ?? []).map((tile) => tile.id);
    Tiles.removeHandTiles(args.player_id, tileIds);
    Tiles.incHandCount(args.player_id, -tileIds.length);
  }

  // Administration::actDiscard — tiles discarded down to the hand limit
  async notif_discardTiles(args) {
    const tileIds = (args.cards ?? []).map((tile) => tile.id);
    Tiles.removeHandTiles(args.player_id, tileIds);
    Tiles.incHandCount(args.player_id, -tileIds.length);
  }

  // Administration::finishAdministration — discard pile shuffled back into the deck
  // TODO: nothing to update yet, the deck is not displayed. `args.deckCount` holds the new size.
  async notif_deckReformed(args) {}

  // Helper method for sliding tiles from top bar
  private async slideTileFromTopBar(tile: SanctuaryTile, cell: HTMLElement) {
    await Tiles.slideTileFromTopBar(tile, cell, slide);
  }

  // Animal::actPlayAnimal — animal tile played from hand onto the map
  async notif_animalPlayed(args) {
    await Tiles.playTileFromHand(
      args.animal,
      args.player_id,
      slide,
      (tile, cell) => this.slideTileFromTopBar(tile, cell),
      addCustomTooltip
    );
  }

  // Building::actPlayBuilding and Project::actPlayProject (non-release projects)
  async notif_buildingPlayed(args) {
    await Tiles.playTileFromHand(
      args.building ?? args.project,
      args.player_id,
      slide,
      (tile, cell) => this.slideTileFromTopBar(tile, cell),
      addCustomTooltip
    );
  }

  // Project::actPlayProject — release project replaces a tile already on the map
  async notif_projectReleased(args) {
    if (args.existingId) {
      Tiles.removeTileFromBoard(args.player_id, args.existingId);
    }
    await Tiles.playTileFromHand(
      args.project,
      args.player_id,
      slide,
      (tile, cell) => this.slideTileFromTopBar(tile, cell),
      addCustomTooltip
    );
  }

  // PlaceOpenAreas::actPlaceOpenArea — open area tile placed on the map
  async notif_openAreaPlaced(args) {
    await Tiles.playTileFromHand(
      args.openArea,
      args.player_id,
      slide,
      (tile, cell) => this.slideTileFromTopBar(tile, cell),
      addCustomTooltip
    );
  }

  // Relocate::actRelocate — tile moved from one cell of the map to another
  async notif_tileRelocated(args) {
    Tiles.clearMapCell(args.player_id, args.fromX, args.fromY);
    Tiles.setTileOnBoard(args.player_id, args.tile, addCustomTooltip);
  }

  // Pouch::actPouch — tiles spent from hand in exchange for pouch markers
  async notif_pouchGained(args) {
    const tileIds = args.cardIds ?? [];
    Tiles.removeHandTiles(args.player_id, tileIds);
    Tiles.incHandCount(args.player_id, -tileIds.length);
    players.setPouch(args.player_id, args.pouch);
  }
}
