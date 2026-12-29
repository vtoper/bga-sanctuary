import { getAnimationManager } from './libLoader';
import {
  addUpdatePlayerOrderingCallback,
  getCurrentPlayerId,
  attachRegisteredTooltips,
  addCustomTooltip,
  createDivElement,
  insertDivElement,
  slide,
} from './framework/utils';
import { formatIcon } from './format';

// Must stay in sync with ZooMap::createGrid dimensions in ZooMap.php
const ZOO_MAP_GRID_DIM = { x: 7, y: 4 };

export class Players {
  game: any;
  bga: ExtendedBga;
  gamedatas: SanctuaryGamedatas | null = null;
  private counters: Map<string, Counter> = new Map();

  init(gamedatas: SanctuaryGamedatas, game: any, bga: ExtendedBga) {
    this.game = game;
    this.bga = bga;
    this.gamedatas = gamedatas;

    // Current player's board first (own line), then other players after
    const currentPlayerId = String(getCurrentPlayerId());
    const orderedPlayers = [
      ...Object.values(this.gamedatas.players).filter((p) => String(p.id) === currentPlayerId),
      ...Object.values(this.gamedatas.players).filter((p) => String(p.id) !== currentPlayerId),
    ];
    for (const player of orderedPlayers) {
      this.createPlayerBoard(player);
      this.setupPlayerPanel(player);
    }

    this.setupPlayersCounters(gamedatas);
    this.createPlayerHand();
  }

  /**
   * Create the floating hand drawer for the current player, fixed to bottom of screen.
   */
  private createPlayerHand() {
    const currentPlayerId = getCurrentPlayerId();
    const player = this.gamedatas.players[currentPlayerId];
    if (!player) {
      return; // spectator
    }

    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="floating-hand-wrapper">
        <div id="floating-hand-button-container">
          <div id="floating-hand-button" title="${_('Hand')}">
            <div class="icon-hand">✋</div>
          </div>
        </div>
        <div id="player-hand-${player.id}" class="sanctuary-player-hand">
          <div class="player-hand-tiles" id="hand-tiles-${player.id}"></div>
        </div>
      </div>`
    );

    document.getElementById('floating-hand-button')?.addEventListener('click', () => {
      document.getElementById('floating-hand-wrapper')?.toggleAttribute('data-open');
    });
  }

  setPouch(playerId: string | number, pouch: number) {
    const counter = this.counters.get(`${playerId}-pouch`);
    if (counter) {
      counter.toValue(pouch);
    }

    const player = this.gamedatas?.players[playerId];
    if (player) {
      player.pouch = pouch;
    }
  }

  setHandCount(playerId: string | number, handCount: number) {
    const counter = this.counters.get(`${playerId}-handCount`);
    if (counter) {
      counter.toValue(handCount);
    }
  }

  incHandCount(playerId: string | number, delta: number) {
    const counter = this.counters.get(`${playerId}-handCount`);
    if (counter) {
      counter.incValue(delta);
    }
  }

  /**
   * Re-render everything from a fresh getAllDatas payload (sent by `refreshUI` after an undo).
   */
  refreshUI(data: SanctuaryGamedatas) {
    if (!this.gamedatas) {
      return;
    }

    this.gamedatas.players = data.players;
    this.gamedatas.tiles = data.tiles ?? [];

    for (const playerId in this.gamedatas.players) {
      const player = this.gamedatas.players[playerId];
      this.setHandCount(playerId, player.handCount ?? 0);
      this.setPouch(playerId, player.pouch ?? 0);
      this.setActionCards(playerId, player.actionCards ?? []);
      this.setIcons(playerId, player.icons ?? {});
    }

    const currentPlayer = this.gamedatas.players[getCurrentPlayerId()];
  }

  getMapCellNode(playerId: string | number, x: number, y: number): HTMLElement | null {
    return document.getElementById(`zoo-map-cell-${playerId}-${x}_${y}`);
  }

  // Icon groups matching PHP Icons::CONTINENTS_AND_TYPES_AND_HABITATS
  private static readonly ICON_GROUPS = [
    ['Africa', 'Europe', 'Asia', 'Americas', 'Australia'],
    ['Bird', 'Predator', 'Herbivore', 'Reptile', 'Primate', 'PettingZoo'],
    ['Rock', 'Water', 'Forest', 'Undefined'],
  ];

  /**
   * Inject counter HTML and icons-summary into the BGA player panel.
   */
  private setupPlayerPanel(player: SanctuaryPlayer) {
    const panelNode = document.getElementById(`player_board_${player.id}`);
    if (!panelNode) {
      return;
    }

    const iconRowsHtml = Players.ICON_GROUPS.map((group) => {
      const iconsHtml = group
        .map(
          (icon) =>
            `<div class="icon-counter empty" id="icon-${player.id}-${icon}" data-icon="${icon}">
              <span class="icon-badge" data-type="${icon}"></span>
              <span class="icon-count">0</span>
            </div>`
        )
        .join('');
      return `<div class="icons-row">${iconsHtml}</div>`;
    }).join('');

    panelNode.insertAdjacentHTML(
      'beforeend',
      `<div class="sanctuary-player-info">
        <div class="sanctuary-counter-holder">
          <div class="sanctuary-icon icon-handcount" id="counter-${player.id}-handCount"></div>
        </div>
        <div class="sanctuary-counter-holder">
          <div class="sanctuary-icon icon-pouch" id="counter-${player.id}-pouch"></div>
        </div>
      </div>
      <div class="sanctuary-icons-summary">
        ${iconRowsHtml}
      </div>`
    );

    // Populate initial icon counts from gamedatas
    if (player.icons) {
      this.setIcons(player.id, player.icons);
    }
  }

  setIcons(playerId: string | number, icons: { [iconName: string]: number }) {
    for (const [iconName, count] of Object.entries(icons)) {
      const el = document.getElementById(`icon-${playerId}-${iconName}`);
      if (!el) continue;
      const countEl = el.querySelector('.icon-count');
      if (countEl) countEl.textContent = `${count}`;
      el.classList.toggle('empty', count === 0);
    }
  }

  private setupPlayersCounters(gamedatas: SanctuaryGamedatas) {
    for (const playerId in gamedatas.players) {
      const player = gamedatas.players[playerId];
      const resources: Array<{
        key: keyof SanctuaryPlayer;
        initial: number;
      }> = [
        { key: 'handCount', initial: player.handCount ?? 0 },
        { key: 'pouch', initial: player.pouch ?? 0 },
      ];

      for (const { key, initial } of resources) {
        const elementId = `counter-${playerId}-${key}`;
        const el = document.getElementById(elementId);
        if (!el) continue;

        const counter = new ebg.counter();
        counter.create(elementId);
        counter.setValue(initial);
        this.counters.set(`${playerId}-${key}`, counter);
      }
    }
  }

  /**
   * Create the board (zoo map) of a player and insert it in the DOM.
   */
  private createPlayerBoard(player: SanctuaryPlayer) {
    const playerBoardsElement = document.getElementById('player-boards-container');
    const boardNode = insertDivElement(playerBoardsElement, `player-board-${player.id}`, 'sanctuary-player-board');
    boardNode.insertAdjacentHTML(
      'beforeend',
      `<div class="zoo-map" id="zoo-map-${player.id}">
        <div class="zoo-map-border" style="border-color:#${player.color}"></div>
        <div class="zoo-map-header">
          <div class="zoo-map-player-name" style="border-color:#${player.color}">${this.bga.players.getFormattedPlayerName(+player.id)}</div>
        </div>
        <div class="zoo-map-board">
          <div class="zoo-board" id="zoo-board-${player.id}"></div>
        </div>
        <div class="action-cards" id="action-cards-${player.id}"></div>
          <div class="pouch-marker" title="${_('Pouch markers')}">
            <span class="pouch-marker-label">${_('Pouch')}</span>
            <span class="pouch-marker-value" id="pouch-counter-${player.id}">${player.pouch}</span>
          </div>
      </div>`
    );

    this.renderZooMapGrid(player.id);
    this.setActionCards(player.id, player.actionCards ?? []);
  }

  setActionCards(playerId: string | number, actionCards: SanctuaryActionCard[]) {
    const actionCardsNode = document.getElementById(`action-cards-${playerId}`);
    if (!actionCardsNode) {
      return;
    }

    actionCardsNode.innerHTML = '';
    [...actionCards]
      .sort((first, second) => first.strength - second.strength)
      .forEach((card) => {
        const cardNode = createDivElement(`action-card-${playerId}-${card.id}`, 'action-card', {
          cardId: `${card.id}`,
          position: `${card.strength}`,
          type: card.type,
          level: `${card.level}`,
        });
        cardNode.classList.toggle('active', card.status == 1);
        cardNode.innerHTML = `<span class="action-card-strength">${Players.getCurrentStrength(card)}</span>`;
        actionCardsNode.appendChild(cardNode);
      });
  }

  /**
   * Slot the card acts at: an upgraded (level II) card acts one slot further than the one it sits in.
   */
  private static getCurrentStrength(card: SanctuaryActionCard): number {
    return card.level == 2 ? card.strength + 1 : card.strength;
  }

  getActionCardNode(playerId: string | number, cardId: number | string): HTMLElement | null {
    return document.getElementById(`action-card-${playerId}-${cardId}`);
  }

  /**
   * Status 1 marks the action card chosen for the current turn, 0 releases it.
   */
  setActionCardStatus(playerId: string | number, cardId: number | string, status: number) {
    this.getActionCardNode(playerId, cardId)?.classList.toggle('active', status == 1);
  }

  /**
   * A level II card shows the second row of the sprite and acts one slot further.
   */
  setActionCardLevel(playerId: string | number, cardId: number | string, level: number) {
    const cardNode = this.getActionCardNode(playerId, cardId);
    if (!cardNode) {
      return;
    }

    cardNode.dataset.level = `${level}`;
    const strength = Number(cardNode.dataset.position);
    const strengthNode = cardNode.querySelector('.action-card-strength');
    if (strengthNode) {
      strengthNode.textContent = `${level == 2 ? strength + 1 : strength}`;
    }
  }

  /**
   * Generate the hex cells of a player's zoo map, mirroring ZooMap::createGrid in ZooMap.php.
   */
  private renderZooMapGrid(playerId: string) {
    const zooBoard = document.getElementById(`zoo-board-${playerId}`);
    if (!zooBoard) {
      return;
    }

    for (let x = 0; x < ZOO_MAP_GRID_DIM.x; x++) {
      const size = ZOO_MAP_GRID_DIM.y - (x % 2 === 0 ? 1 : 0);
      for (let y = 0; y < size; y++) {
        const row = 2 * y + (x % 2 === 0 ? 1 : 0);
        const cell = createDivElement(`zoo-map-cell-${playerId}-${x}_${row}`, 'zoo-map-cell', {
          x: `${x}`,
          y: `${row}`,
        });
        cell.style.setProperty('grid-column', `${3 * x + 1} / span 4`);
        cell.style.setProperty('grid-row', `${row + 1} / span 2`);
        zooBoard.appendChild(cell);
      }
    }
  }
}

export const players = new Players();
