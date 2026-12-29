import { Game } from '../Game';
import { players } from '../Players';
import { Tiles } from '../Tiles';
import { onClick } from '../framework/event';
import { clearPossible, performAction } from '../framework/utils';

export class TakeTile {
  game: Game;
  bga: ExtendedBga;
  private args: TakeTileArgs | null = null;
  private selectedCardIds: string[] = [];

  constructor(game: Game, bga: ExtendedBga) {
    this.game = game;
    this.bga = bga;
  }

  /**
   * This method is called each time we are entering the game state. You can use this method to perform some user interface changes at this moment.
   */
  onEnteringState(args: TakeTileArgs, isCurrentPlayerActive: boolean) {
    this.args = args;
    this.selectedCardIds = [];
    if (isCurrentPlayerActive) {
      this.refresh();
    }
  }

  /**
   * This method is called each time we are leaving the game state. You can use this method to perform some user interface changes at this moment.
   */
  onLeavingState(args: object, isCurrentPlayerActive: boolean) {
    this.args = null;
    this.selectedCardIds = [];
    clearPossible();
  }

  private refresh() {
    clearPossible();
    this.makePoolSelectable();
    this.updateStatusBar();
  }

  private makePoolSelectable() {
    for (const cardId of this.args?.cardIds ?? []) {
      const node = Tiles.getTileLocation(cardId);
      if (!node) {
        continue;
      }

      node.classList.toggle('selected', this.selectedCardIds.includes(cardId));
      onClick(node, () => this.toggleTile(cardId));
    }
  }

  private toggleTile(cardId: string) {
    if (this.selectedCardIds.includes(cardId)) {
      this.selectedCardIds = this.selectedCardIds.filter((selectedId) => selectedId !== cardId);
    } else if (this.selectedCardIds.length < this.requiredCount()) {
      this.selectedCardIds.push(cardId);
    }
    this.refresh();
  }

  private requiredCount() {
    return Math.min(this.args?.n ?? 1, (this.args?.cardIds ?? []).length);
  }

  private updateStatusBar() {
    this.bga.statusBar.removeActionButtons();
    const required = this.requiredCount();
    this.bga.statusBar.addActionButton(
      `${_('Take tile')} (${this.selectedCardIds.length}/${required})`,
      () => performAction('actTakeTile', { cardIds: JSON.stringify(this.selectedCardIds) }),
      { disabled: this.selectedCardIds.length !== required },
    );
  }
}
