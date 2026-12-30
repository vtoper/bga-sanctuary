import { players } from '../Players';
import { Tiles } from '../Tiles';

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
    Tiles.setupTiles(args.pool ?? []);
  }

  // TODO: Add the visual Solo-token and river updates for this notification.
  async notif_soloTokenRevealed(args: SoloTokenRevealedArgs) {
    void args;
  }

  // TakeTile::actTakeTile — tiles slide from their market slot into the player's hand
  async notif_takeTiles(args) {
    await Tiles.takeTilesFromPool(
      args.cards ?? [],
      args.player_id,
      `player_board_${args.player_id}`
    );
  }

  // Tiles::draw, private part — the drawing player also gets the actual tiles
  async notif_pDrawCards(args) {
    Tiles.addTilesToHand(args.player_id, args.cards ?? []);
  }

  // Tiles::notificationDiscardCards, private part — the discarding player gets the actual tiles
  async notif_pDiscardCards(args) {
    const tileIds = (args.cards ?? []).map((tile) => tile.id);
    Tiles.removeHandTiles(args.player_id, tileIds);
  }

  // Administration::actDiscard — tiles discarded down to the hand limit
  async notif_discardTiles(args) {
    const tileIds = (args.cards ?? []).map((tile) => tile.id);
    Tiles.removeHandTiles(args.player_id, tileIds);
  }

  // Administration::finishAdministration — discard pile shuffled back into the deck
  // TODO: nothing to update yet, the deck is not displayed. `args.deckCount` holds the new size.
  async notif_deckReformed(args) {}

  // Animal::actPlayAnimal — animal tile played from hand onto the map
  async notif_animalPlayed(args) {
    await Tiles.playTileFromHand(args.animal, args.player_id);
  }

  // Building::actPlayBuilding and Project::actPlayProject (non-release projects)
  async notif_buildingPlayed(args) {
    await Tiles.playTileFromHand(args.building ?? args.project, args.player_id);
  }

  // Project::actPlayProject — release project replaces a tile already on the map
  async notif_projectReleased(args) {
    if (args.existingId) {
      Tiles.removeTileFromBoard(args.existingId);
    }
    await Tiles.playTileFromHand(args.project, args.player_id);
  }

  // PlaceOpenAreas::actPlaceOpenArea — open area tile placed on the map
  async notif_openAreaPlaced(args) {
    await Tiles.playTileFromHand(args.openArea, args.player_id);
  }

  // Relocate::actRelocate — tile moved from one cell of the map to another
  async notif_tileRelocated(args) {
    Tiles.clearMapCell(args.player_id, args.fromX, args.fromY);
    Tiles.setTileOnBoard(args.player_id, args.tile);
  }

  // Pouch::actPouch — tiles spent from hand in exchange for pouch markers
  async notif_pouchGained(args) {
    const tileIds = args.cardIds ?? [];
    Tiles.removeHandTiles(args.player_id, tileIds);
    players.setPouch(args.player_id, args.pouch);
  }
}
