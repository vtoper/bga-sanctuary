<?php

namespace Bga\Games\sanctuary\Managers;

use Bga\Games\sanctuary\Game;
use Bga\Games\sanctuary\Models\Component;
use Bga\Games\Sanctuary\Constants\Icons;

class Globals extends \Bga\Games\sanctuary\Framework\Db\Globals
{
    protected static array $data = [];
    protected static bool $initialized = false;
    protected static array $variables = [
        'firstPlayer' => 'int',

        // Setup
        'initialMapSelection' => 'obj',
        'initialSelection' => 'obj',

        'map' => 'int',
        'engine' => 'obj',
        // conservation board
        'conservationBoard' => 'obj',

        // Game options
        'solo' => 'bool',
        'soloTokenStack' => 'obj',
        'lastSoloToken' => 'int',
        'soloResult' => 'str',
        'peaceful' => 'bool',
        'firstGame' => 'bool',
        'beginner' => 'bool',

        'activeActionCard' => 'obj',

        // effets
        'effectHunter' => 'obj',

        // end of game
        'endRemainingPlayers' => 'obj',
        'endFinalScoringDone' => 'bool',
        'endTriggered' => 'bool',
        'end' => 'bool',
    ];

    /*
    * Setup new game
    */
    public static function setupNewGame(array $players, array $options): void
    {
        $isSolo = count($players) == 1;
        self::setSolo($isSolo);
        self::setSoloTokenStack([]);
        self::setLastSoloToken(0);
        self::setSoloResult($isSolo ? self::SOLO_RESULT_IN_PROGRESS : '');

        if ($isSolo) {
            $tokenCount = (int) Game::$instance->tableOptions->get(self::OPTION_SOLO_TIMER);
            if (!in_array($tokenCount, [18, 15, 12], true)) {
                throw new \InvalidArgumentException('Invalid solo timer option: ' . $tokenCount);
            }

            $soloTokens = [];
            for ($copy = 0; $copy < 3; $copy++) {
                for ($position = 1; $position <= 6; $position++) {
                    $soloTokens[] = $position;
                }
            }
            shuffle($soloTokens);
            self::setSoloTokenStack(array_slice($soloTokens, 0, $tokenCount));
        }

        self::setEndRemainingPlayers([]);
        self::setEndTriggered(false);
        self::setEndFinalScoringDone(false);

        // Conservation board
        // We take 5 randomly from the 10 available
        $conservationBoard = [];
        $available = Icons::CONTINENTS_AND_TYPES;
        shuffle($available);
        $conservationBoard = array_slice($available, 0, 5);
        self::setConservationBoard($conservationBoard);
        self::setMap(Game::$instance->tableOptions->get(Globals::OPTION_MAP));
    }

    public static function getUiData(int $playerId): array
    {
        $data = self::getAll();
        unset($data['soloTokenStack']);
        $data['soloTokensRemaining'] = count(self::getSoloTokenStack());
        return $data;
    }

    public static function revealSoloToken(): int
    {
        $stack = self::getSoloTokenStack();
        if (empty($stack)) {
            throw new \Bga\GameFramework\SystemException('The solo token stack is empty before the game has ended');
        }

        $position = (int) array_pop($stack);
        self::setSoloTokenStack($stack);
        self::setLastSoloToken($position);
        return $position;
    }

    /*
    ██╗  ██╗███████╗██╗     ██████╗ ███████╗██████╗ ███████╗
    ██║  ██║██╔════╝██║     ██╔══██╗██╔════╝██╔══██╗██╔════╝
    ███████║█████╗  ██║     ██████╔╝█████╗  ██████╔╝███████╗
    ██╔══██║██╔══╝  ██║     ██╔═══╝ ██╔══╝  ██╔══██╗╚════██║
    ██║  ██║███████╗███████╗██║     ███████╗██║  ██║███████║
    ╚═╝  ╚═╝╚══════╝╚══════╝╚═╝     ╚══════╝╚═╝  ╚═╝╚══════╝

    */



    /*
     ██████╗ ██████╗ ███╗   ██╗███████╗████████╗ █████╗ ███╗   ██╗████████╗███████╗
    ██╔════╝██╔═══██╗████╗  ██║██╔════╝╚══██╔══╝██╔══██╗████╗  ██║╚══██╔══╝██╔════╝
    ██║     ██║   ██║██╔██╗ ██║███████╗   ██║   ███████║██╔██╗ ██║   ██║   ███████╗
    ██║     ██║   ██║██║╚██╗██║╚════██║   ██║   ██╔══██║██║╚██╗██║   ██║   ╚════██║
    ╚██████╗╚██████╔╝██║ ╚████║███████║   ██║   ██║  ██║██║ ╚████║   ██║   ███████║
     ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═══╝   ╚═╝   ╚══════╝

    */

    const OPTION_MAP = 110;
    const OPTION_SOLO_TIMER = 111;

    const SOLO_RESULT_IN_PROGRESS = 'inProgress';
    const SOLO_RESULT_WON = 'won';
    const SOLO_RESULT_LOST = 'lost';
}
