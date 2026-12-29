// import { PlayerTurn } from './States/PlayerTurn';
import { ConfirmTurn } from './framework/states/ConfirmTurn';
import { StateProcessor } from './framework/StateProcessor';
import {
  clearPersistantActionButtonsNode,
  clearRestartActionButtonsNode,
  debug,
  getCurrentPlayerId,
  getRestartActionButtonsNode,
  initUtils,
} from './framework/utils';
import { ResolveChoice } from './framework/states/ResolveChoice';
import { overrideGamePrototype } from './framework/overrideGamePrototype';
import { DummyEnd } from './framework/states/DummyEnd';
import { showEngine } from './framework/engine';
import { AnytimeActions } from './framework/states/AnytimeActions';

import notifications from './notifications';
import { TakeTile } from './states/TakeTile';
import { ChooseActionCard } from './states/ChooseActionCard';
import { Animal } from './states/Animal';
import { Building } from './states/Building';
import { Project } from './states/Project';
import { Conservation } from './states/Conservation';
import { Upgrade } from './states/Upgrade';
import { Administration } from './states/Administration';
import { Hunter } from './states/Hunter';
import { PlaceOpenAreas } from './states/PlaceOpenAreas';
import { Pouch } from './states/Pouch';
import { MoveActionCard } from './states/MoveActionCard';
import { Relocate } from './states/Relocate';

import { players } from './Players';
import { Tiles } from './Tiles';
import { addCustomTooltip } from './framework/utils';

export class Game {
  bga: ExtendedBga;
  stateProcessor: StateProcessor;
  gamedatas: SanctuaryGamedatas;

  //   private playerTurn: PlayerTurn;

  constructor(bga: ExtendedBga) {
    console.log('sanctuary constructor');
    this.bga = bga;

    // Framework
    this.bga.states.register('ConfirmTurn', new ConfirmTurn(this, bga));
    this.bga.states.register('ConfirmPartialTurn', new ConfirmTurn(this, bga));
    this.bga.states.register('ResolveChoice', new ResolveChoice(this, bga));
    this.bga.states.register('client_selectAnytimeAction', new AnytimeActions(this, bga));
    this.bga.states.register('DummyEnd', new DummyEnd(this, bga));

    this.bga.states.register('TakeTile', new TakeTile(this, bga));
    this.bga.states.register('ChooseActionCard', new ChooseActionCard(this, bga));
    this.bga.states.register('Animal', new Animal(this, bga));
    this.bga.states.register('Building', new Building(this, bga));
    this.bga.states.register('Project', new Project(this, bga));
    this.bga.states.register('Conservation', new Conservation(this, bga));
    this.bga.states.register('Upgrade', new Upgrade(this, bga));
    this.bga.states.register('Administration', new Administration(this, bga));
    this.bga.states.register('Hunter', new Hunter(this, bga));
    this.bga.states.register('PlaceOpenAreas', new PlaceOpenAreas(this, bga));
    this.bga.states.register('Pouch', new Pouch(this, bga));
    this.bga.states.register('MoveActionCard', new MoveActionCard(this, bga));
    this.bga.states.register('Relocate', new Relocate(this, bga));

    // Uncomment the next line to show debug informations about state changes in the console. Remove before going to production!
    this.bga.states.logger = console.log;

    this.stateProcessor = new StateProcessor(this, bga);
    initUtils(this.bga);

    // Here, you can init the global variables of your user interface
    // Example:
    // this.myGlobalValue = 0;
  }

  /*
        setup:
        
        This method must set up the game user interface according to current game situation specified
        in parameters.
        
        The method is called each time the game interface is displayed to a player, ie:
        _ when the game starts
        _ when a player refreshes the game page (F5)
        
        "gamedatas" argument contains all datas retrieved by your "getAllDatas" PHP method.
    */

  setup(gamedatas: SanctuaryGamedatas) {
    console.log('Starting game setup');
    console.debug(gamedatas);
    this.gamedatas = gamedatas;
    $('game_play_area').insertAdjacentHTML(
      'beforeend',
      `<div id="sanctuary-container">
        <div id="tiles-pool-container"></div>
        <div id="player-boards-container"></div>
      </div>`
    );
    $('sanctuary-container').dataset.map = String(gamedatas.map);

    // Initialize players first (creates the board DOM structure)
    players.init(gamedatas, this, this.bga);

    // Then initialize tiles (requires board cells to exist)
    Tiles.createTilePool();
    Tiles.setTilePool(gamedatas.tiles ?? [], Tiles.getPoolSlotNode.bind(Tiles), addCustomTooltip);

    // Setup board tiles for all players
    for (const playerId in gamedatas.players) {
      Tiles.setBoardTiles(playerId, gamedatas.tiles ?? [], addCustomTooltip);
    }

    // Setup current player's hand
    const currentPlayerId = String(getCurrentPlayerId());
    const currentPlayerHand = document.getElementById(`hand-tiles-${currentPlayerId}`);
    if (currentPlayerHand && gamedatas.players[currentPlayerId]) {
      Tiles.setHand(currentPlayerHand, gamedatas.players[currentPlayerId].hand ?? [], addCustomTooltip);
    }

    // Setup game notifications to handle (see "setupNotifications" method below)
    this.setupNotifications();
    overrideGamePrototype(this.bga.gameui);
    console.log('Ending game setup');
  }

  ///////////////////////////////////////////////////
  //// Utility methods

  /*
    
        Here, you can defines some utility methods that you can use everywhere in your javascript
        script. Typically, functions that are used in multiple state classes or outside a state class.
    
    */

  ///////////////////////////////////////////////////
  //// Reaction to cometD notifications

  /*
        setupNotifications:
        
        In this method, you associate each of your game notifications with your local method to handle it.
        
        Note: game notification names correspond to "bga->notify->all" calls in your Game.php file.
    
    */
  setupNotifications() {
    console.log('notifications subscriptions setup');

    // automatically listen to the notifications, based on the `notif_xxx` function on this class.
    // Uncomment the logger param to see debug information in the console about notifications.
    this.bga.notifications.setupPromiseNotifications({
      logger: console.log,
      handlers: [this, ...this.bga.states.getStateClasses(), ...notifications],
      onStart: (notifName, msg, args) => {
        $('pagemaintitletext').innerHTML = msg;
        $('gameaction_status').innerHTML = msg;
      },
      onEnd: (notifName, msg, args) => {
        $('pagemaintitletext').innerHTML = '';
        $('gameaction_status').innerHTML = '';
      },
    });

    // Public/private pairs: the player concerned only handles the private notification,
    // which carries the actual tiles instead of a count.
    const notifqueue = (this.bga.gameui as any).notifqueue;
    for (const publicNotif of ['drawTiles', 'discardCards']) {
      notifqueue.setIgnoreNotificationCheck(publicNotif, (notif) => notif.args.player_id == getCurrentPlayerId());
    }
  }

  onEnteringState(stateName: string, args: Gamestate) {
    console.debug('Entering state', stateName, args);
    getRestartActionButtonsNode().innerHTML = '';
    this.stateProcessor.process(args.args, args);
  }

  // TODO: from this point and below, you can write your game notifications handling methods

  /*
    Example:
    async notif_cardPlayed( args ) {
        // Note: args contains the arguments specified during you "notifyAllPlayers" / "notifyPlayer" PHP call
        
        // TODO: play the card in the user interface.
    }
    */

  async notif_showEngine(args: EngineShownArgs) {
    showEngine(args.engine);
  }
}
