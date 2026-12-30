<?php

declare(strict_types=1);

namespace Bga\Games\Sanctuary\States;

use Bga\GameFramework\StateType;
use Bga\Games\Sanctuary\Game;
use Bga\Games\Sanctuary\Managers\Players;
use Bga\Games\Sanctuary\Managers\Globals;
use Bga\Games\Sanctuary\Constants\States;


class EndScore extends \Bga\GameFramework\States\GameState
{

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: States::ST_END_GAME_SCORING,
            type: StateType::GAME,
        );
    }

    /**
     * Game state action, example content.
     *
     * The onEnteringState method of state `EndScore` is called just before the end of the game.
     */
    public function onEnteringState()
    {
        // Here, we would compute scores if they are not updated live, and compute average statistics
        foreach (Players::getAll() as $pId => $player) {
            $player->computeScore(true);
        }

        if (Globals::isSolo()) {
            if (Globals::getSoloResult() === Globals::SOLO_RESULT_WON) {
                $this->notify->all('message', clienttranslate('You win the solo game'));
            } elseif (Globals::getSoloResult() === Globals::SOLO_RESULT_LOST) {
                $this->notify->all('message', clienttranslate('You lose the solo game'));
            }
        }

        return States::ST_END_GAME;
    }
}
