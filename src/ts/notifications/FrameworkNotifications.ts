import { players } from '../Players';
import { Tiles } from '../Tiles';
import { getCurrentPlayerId } from '../framework/utils';

/**
 * Handlers for the notifications sent by the engine framework (undo / restart turn).
 */
export class FrameworkNotifications {
  bga: ExtendedBga;

  constructor(bga: ExtendedBga) {
    this.bga = bga;
  }

  // Log::revertTurn — drop the log entries of the turn being restarted
  async notif_clearTurn(args) {
    this.bga.gameui.cancelLogs(args.notifIds ?? []);
  }

  // Log::revertTurn — private full state resend, used to rebuild the UI after an undo
  async notif_refreshUI(args) {
    players.refreshUI(args.data);
    // Refresh tiles
    for (const playerId in args.data.players) {
      Tiles.clearPlayerMap(playerId);
    }
    Tiles.setupTiles(args.data.tiles ?? []);
    const currentPlayerId = String(getCurrentPlayerId());
    if (args.data.players[currentPlayerId]) {
      Tiles.setHand(currentPlayerId, args.data.players[currentPlayerId].hand ?? []);
    }
  }
}
