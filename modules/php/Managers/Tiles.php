<?php

namespace Bga\Games\sanctuary\Managers;

use Bga\Games\sanctuary\Framework\Db\CachedPieces;
use Bga\Games\sanctuary\Framework\Db\Collection;
use Bga\Games\sanctuary\Framework\Engine\Utils;
use Bga\Games\sanctuary\Game;
use Bga\Games\sanctuary\Models\Tile;
use Bga\Games\sanctuary\Models\Player;
use Bga\Games\Sanctuary\FlowConvertor;

class Tiles extends CachedPieces
{
  protected static string $table = 'tiles';
  protected static string $prefix = 'tiles_';
  protected static array $customFields = ['player_id', 'extra_datas', 'x', 'y'];
  protected static bool $autoIncrement = false;
  protected static bool $autoremovePrefix = false;
  protected static bool $autoreshuffle = true;
  protected static array $autoreshuffleCustom = ['deck' => 'discard'];
  protected static ?Collection $datas = null;

  protected static function cast(array $card): Tile
  {
    if (explode($card['tiles_id'], '_')[0] == 'openArea') {
      return new \Bga\Games\sanctuary\Tiles\OpenArea($card);
    } elseif (explode($card['tiles_id'], '_')[0] == 'startingPosition') {
      return new \Bga\Games\sanctuary\Tiles\StartingPosition($card);
    }
    return self::getCardInstance($card['tiles_id'], $card);
  }

  public static function getCardInstance(string $id, array $data = null): Tile
  {
    $t = explode('_', $id);
    if ($t[0] == 'openArea') {
      return new \Bga\Games\sanctuary\Tiles\OpenArea($data);
    } elseif ($t[0] == 'startingPosition') {
      return new \Bga\Games\sanctuary\Tiles\StartingPosition($data);
    }
    // First part before _ specify the type and the numbering
    $prefixes = [
      'A' => 'Animals',
      'B' => 'Buildings',
      'P' => 'Projects',
    ];
    $prefix = $prefixes[$t[0][0]];
    $className = "Bga\\Games\\sanctuary\\Tiles\\$prefix\\$id";
    return new $className($data);
  }

  public static function getUiData(): array
  {
    // return self::getAll()->ui();
    return self::getPool()
      ->merge(self::getInLocationOrdered('pool%'))
      ->merge(self::getInLocationOrdered('board'))
      ->ui();
  }

  ///////////////////////////////////
  //  ____       _
  // / ___|  ___| |_ _   _ _ __
  // \___ \ / _ \ __| | | | '_ \
  //  ___) |  __/ |_| |_| | |_) |
  // |____/ \___|\__|\__,_| .__/
  //                      |_|
  ///////////////////////////////////

  /* Creation of the tiles */
  public static function setupNewGame(array $players, array $options)
  {
    // Load list of tiles
    include dirname(__FILE__) . '/../Tiles/list.inc.php';

    $baseProjects = [];
    foreach ($cardIds as $cId) {
      $card = self::getCardInstance($cId);
      if (!$card->isSupported($players, $options)) {
        continue;
      }

      $type = $card->getType();
      $location = self::DECK;


      $tiles[$cId] = [
        'id' => $cId,
        'location' => $location,
      ];
    }

    // Create the tiles
    self::create($tiles, null);
    self::shuffle('deck');
    self::fillPool();
  }

  // Used once the players are done with choosing their zoo map
  public static function initialDraw()
  {
    foreach (Players::getAll() as $pId => $player) {
      $tiles = self::draw($player, 8);
    }
  }



  //////////////////////////
  //  ____             _
  // |  _ \ ___   ___ | |
  // | |_) / _ \ / _ \| |
  // |  __/ (_) | (_) | |
  // |_|   \___/ \___/|_|
  //////////////////////////

  /**
   * Return the tiles in the pool with a pool number < $poolNumberLimit
   */
  public static function getPool(int $poolNumberLimit = 6, string $type = null): Collection
  {
    return self::getInLocationOrdered(['pool', '%'])->filter(function ($card) use ($poolNumberLimit, $type) {
      return $card->getPoolNumber() <= $poolNumberLimit && (is_null($type) || $card->getType() == $type);
    });
  }

  /**
   * Remove a tile at the Solo-token position, falling back to the lowest occupied position.
   *
   *
   * @return Tile|null
   */
  public static function removePoolTileForSolo(int $position): ?Tile
  {
    $tile = self::getInLocation(['pool', $position])->first();
    $removedPosition = $position;

    if (is_null($tile)) {
      for ($slot = 1; $slot <= 6; $slot++) {
        $tile = self::getInLocation(['pool', $slot])->first();
        if (!is_null($tile)) {
          $removedPosition = $slot;
          break;
        }
      }
    }

    if (is_null($tile)) {
      return null;
    }

    self::discard([$tile->getId()]);
    return self::getSingle($tile->getId());
  }

  // unused
  // public static function getInReputationRange(int $reputation): Collection
  // {
  //   $limitMap = [0, 1, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6];
  //   return self::getPool($limitMap[$reputation] ?? 6);
  // }

  public static function discard(string|array $cardIds, string $discard = 'discard'): array
  {
    $deletedMeeples = [];
    $assignedTileIds = [];
    if (!is_array($cardIds)) {
      $cardIds = [$cardIds];
    }

    $discardedTiles = self::getMany(array_diff($cardIds, $assignedTileIds));
    self::move($discardedTiles->getIds(), $discard);

    return [$discardedTiles, self::getMany($assignedTileIds), $deletedMeeples];
  }

  /**
   * fillPool: slide the tiles on the pool to the left and draw additional tiles to fill the pool
   */
  public static function fillPool()
  {
    if (self::countInLocation(['pool', '%']) == 6) {
      return false;
    }

    // Moving tiles to fill in hole on their left
    $lastHole = null;
    for ($i = 1; $i <= 6; $i++) {
      $card = self::getInLocation(['pool', $i])->first();
      if (is_null($card) && is_null($lastHole)) {
        $lastHole = $i;
      } elseif (!is_null($card) && !is_null($lastHole)) {
        self::move($card->getId(), ['pool', $lastHole]);
        $lastHole++;
      }
    }

    // Drawing tiles to fill remaining holes
    $tiles = [];
    for ($i = $lastHole ?? 7; $i <= 6; $i++) {
      $tiles[] = self::pickOneForLocation('deck', ['pool', $i]);
    }

    if (!empty($tiles)) {
      $pool = self::getInLocation(['pool', '%']);
      Game::get()->bga->notify->all('fillPool', clienttranslate('The display is replenished with ${tile_names}'), [
        'tiles' => $tiles,
        'pool' => $pool->toArray(),
      ]);
    }
  }


  public static function getOfPlayer(int $pId, string $location = 'board'): Collection
  {
    return self::getSelectQuery()
      ->wherePlayer($pId)
      ->where('tiles_location', $location)
      ->orderBy('tiles_id', 'ASC') // to get first animals and then the release
      ->get();
  }

  public static function notificationDiscardTiles(Player $player, array|Collection $tiles, ?string $privateMsg = null, ?string $publicMsg = null,  array $args = [], array $privateArgs = null)
  {
    Game::get()->bga->notify->all(
      'discardTiles',
      $publicMsg ?? clienttranslate('${player_name} discards ${n} tile(s)'),
      $args + [
        'player' => $player,
        'n' => count($tiles),
      ]
    );

    Game::get()->bga->notify->player(
      $player->getId(),
      'pDiscardTiles',
      $privateMsg ?? clienttranslate('You discard ${tile_names}'),
      ($privateArgs ?? $args) + [
        'player' => $player,
        'tiles' => $tiles->toArray(),
      ]
    );
  }


  ////////////////////***************!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!! */

  ////////////////////////////////////////////////////////
  //     _                       _       _   _
  //    / \   ___ ___  ___   ___(_) __ _| |_(_) ___  _ __
  //   / _ \ / __/ __|/ _ \ / __| |/ _` | __| |/ _ \| '_ \
  //  / ___ \\__ \__ \ (_) | (__| | (_| | |_| | (_) | | | |
  // /_/   \_\___/___/\___/ \___|_|\__,_|\__|_|\___/|_| |_|
  ////////////////////////////////////////////////////////

  // unused
  // /**
  //  * Conservation projects in the top row (= played by players)
  //  */
  // public static function getAssociationProjects(): COllection
  // {
  //   return self::getFiltered(null, 'projects_%');
  // }

  ///////////////////////////////////////////////
  //  ____                                 _
  // |  _ \ ___ _ __ ___  ___  _ __   __ _| |
  // | |_) / _ \ '__/ __|/ _ \| '_ \ / _` | |
  // |  __/  __/ |  \__ \ (_) | | | | (_| | |
  // |_|   \___|_|  |___/\___/|_| |_|\__,_|_|
  ///////////////////////////////////////////////

  /**
   * Add a card to a player hand
   */
  public static function addToHand(string $cId, int|object $pId): Tile
  {
    $card = self::getSingle($cId);
    $pId = is_int($pId) ? $pId : $pId->getId();

    $card->setPId($pId);
    $card->setLocation('hand');

    return $card;
  }

  /**
   * Draw tiles from the deck
   */
  public static function draw($player, $n = 1, $fromLocation = 'deck', $toLocation = 'hand')
  {
    $tiles = self::pickForLocation($n, $fromLocation, $toLocation);
    foreach ($tiles as $cId => &$c) {
      self::insertOnTop($cId, $toLocation);
      $c->setPId($player->getId());
    }

    Game::get()->notify->all(
      'drawTiles',
      clienttranslate('${player_name} draws ${n} tile(s) from the deck'),
      [
        'player' => $player,
        'n' => count($tiles),
      ]
    );
    Game::get()->notify->player(
      $player->getId(),
      'pDrawTiles',
      clienttranslate('You draw ${tile_names} from the deck'),
      [
        'player' => $player,
        'tiles' => is_array($tiles) ? $tiles : $tiles->toArray(),
      ]
    );

    return $tiles;
  }

  public static function addToMap(string $cId, int|object $pId, array $pos): Tile
  {
    $card = self::getSingle($cId);
    $pId = is_int($pId) ? $pId : $pId->getId();

    $card->setPId($pId);
    $card->setLocation('board');
    $card->setX($pos['x']);
    $card->setY($pos['y']);
    $card->setState(0);

    return $card;
  }

  /**
   * Get all tiles in hand of player matching the given type
   */
  public static function getHand($pId, $type = null)
  {
    return self::getFiltered($pId, 'hand')
      ->orderBy('state', 'ASC')
      ->filter(function ($card) use ($type) {
        return $type == null || $card->getType() == $type;
      });
  }

  /**
   * Get all scoring tiles in hand of player
   */
  public static function getScoringHand($pId)
  {
    return self::getFiltered($pId, 'scoringHand');
  }

  /**
   * Get all tiles played by player matching the given type
   */
  public static function getPlayedTiles($pId, $type = null)
  {
    return self::getFiltered($pId, 'board')
      ->filter(function ($card) use ($type) {
        return $type == null || $card->getType() == $type;
      });
  }


  /**
   * Check whether a player played a specific card
   */
  public static function hasPlayedCard($pId, $id)
  {
    $card = self::getSingle($id, false);
    return !is_null($card) && $card->isPlayed() && $card->getPId() == $pId;
  }

  ///////////////////////////////////////
  //  _____                 _
  // | ____|_   _____ _ __ | |_ ___
  // |  _| \ \ / / _ \ '_ \| __/ __|
  // | |___ \ V /  __/ | | | |_\__ \
  // |_____| \_/ \___|_| |_|\__|___/
  ///////////////////////////////////////
  // unused
  // /**
  //  * Get all the tiles triggered by an event
  //  */
  // public static function getListeningTiles($event)
  // {
  //   return self::getInLocation('inPlay')
  //     //->merge(self::getInLocation('hand')) Removing hand tiles as shouldn't have listeners on hand
  //     ->filter(function ($card) use ($event) {
  //       return $card->isListeningTo($event);
  //     })
  //     ->getIds();
  // }

  // /**
  //  * Get reaction in form of an ARRAY of node that can be used to activate a card
  //  */
  // public static function getReaction($event, $returnNullIfEmpty = true)
  // {
  //   $listeningTiles = self::getListeningTiles($event);
  //   if (empty($listeningTiles) && $returnNullIfEmpty) {
  //     return null;
  //   }

  //   $childs = [];
  //   foreach ($listeningTiles as $cardId) {
  //     $childs[] = [
  //       'action' => ACTIVATE_CARD,
  //       'pId' => $event['pId'],
  //       'args' => [
  //         'cardId' => $cardId,
  //         'event' => $event,
  //       ],
  //     ];
  //   }

  //   if (empty($childs) && $returnNullIfEmpty) {
  //     return null;
  //   }

  //   return $childs;
  // }

  /**
   * Get reaction to icons
   */
  public static function getIconsReaction($icons, $player, $splitImmediateAndAfter = false)
  {
    $tiles = self::getInLocation('board')->filter(function ($card) {
      return \method_exists($card, 'getIconsReaction');
    });
    $immediate = [];
    $after = [];
    foreach ($tiles as $card) {
      $bonuses = $card->getIconsReaction($icons, $player->getId() == $card->getPId());
      if (empty($bonuses)) {
        continue;
      }
      list($immediate, $after) = FlowConvertor::getFlow($bonuses, '', '', $card->getId());
    }

    return $splitImmediateAndAfter ? [$immediate, $after] : array_merge($immediate, $after);
  }

  // unused
  // /**
  //  * Go trough all played tiles to apply effects
  //  */
  // public static function getAllTilesWithMethod($methodName)
  // {
  //   return self::getInLocation('board')->filter(function ($card) use ($methodName) {
  //     return \method_exists($card, 'on' . $methodName) ||
  //       \method_exists($card, 'onPlayer' . $methodName) ||
  //       \method_exists($card, 'onOpponent' . $methodName);
  //   });
  // }

  // public static function applyEffects($player, $methodName, &$args)
  // {
  //   // Compute a specific ordering if needed
  //   $tiles = self::getAllTilesWithMethod($methodName)->toAssoc();
  //   $nodes = array_keys($tiles);
  //   $edges = [];
  //   $orderName = 'order' . $methodName;
  //   foreach ($tiles as $cId => $card) {
  //     if (\method_exists($card, $orderName)) {
  //       foreach ($card->$orderName() as $constraint) {
  //         $cId2 = $constraint[1];
  //         if (!in_array($cId2, $nodes)) {
  //           continue;
  //         }
  //         $op = $constraint[0];

  //         // Add the edge
  //         $edge = [$op == '<' ? $cId : $cId2, $op == '<' ? $cId2 : $cId];
  //         if (!in_array($edge, $edges)) {
  //           $edges[] = $edge;
  //         }
  //       }
  //     }
  //   }
  //   $topoOrder = Utils::topological_sort($nodes, $edges);
  //   $orderedTiles = [];
  //   foreach ($topoOrder as $cId) {
  //     $orderedTiles[] = $tiles[$cId];
  //   }

  //   // Apply effects
  //   $result = false;
  //   foreach ($orderedTiles as $card) {
  //     $res = self::applyEffect($card, $player, $methodName, $args, false);
  //     $result = $result || $res;
  //   }
  //   return $result;
  // }

  // public static function applyEffect($card, $player, $methodName, &$args, $throwErrorIfNone = false)
  // {
  //   $card = $card instanceof \ARK\Models\ZooCard ? $card : self::get($card);
  //   $res = null;
  //   $listened = true;
  //   $isPlayerEvent = $player->getId() == $card->getPId();

  //   if ($methodName == 'playIcons') {
  //     list($immediate, $after) = FlowConvertor::getFlow($card->getIconsReaction($args['icons'], $isPlayerEvent));
  //     $res =
  //       count($immediate) > 1
  //       ? [
  //         'type' => \NODE_PARALLEL,
  //         'childs' => $immediate,
  //       ]
  //       : (empty($immediate)
  //         ? $after[0] ?? null
  //         : $immediate[0]);
  //   } elseif ($methodName == 'getIncome') {
  //     $income = $card->getIncome();
  //     foreach ($income as &$bonus) {
  //       $bonus['income'] = true;
  //     }
  //     list($immediate, $after) = FlowConvertor::getFlow($income);
  //     $res =
  //       count($immediate) > 1
  //       ? [
  //         'type' => \NODE_PARALLEL,
  //         'childs' => $immediate,
  //       ]
  //       : (empty($immediate)
  //         ? $after[0] ?? null
  //         : $immediate[0]);
  //   } elseif ($player != null && $isPlayerEvent && \method_exists($card, 'onPlayer' . $methodName)) {
  //     $n = 'onPlayer' . $methodName;
  //     $res = $card->$n($player, $args);
  //   } elseif ($player != null && !$isPlayerEvent && \method_exists($card, 'onOpponent' . $methodName)) {
  //     $n = 'onOpponent' . $methodName;
  //     $res = $card->$n($player, $args);
  //   } elseif (\method_exists($card, 'on' . $methodName)) {
  //     $n = 'on' . $methodName;
  //     $res = $card->$n($player, $args);
  //   } else {
  //     $listened = false;
  //   }

  //   if ($throwErrorIfNone && !$listened) {
  //     throw new \BgaVisibleSystemException(
  //       'Trying to apply effect of a card without corresponding listener : ' . $methodName . ' ' . $card->getId()
  //     );
  //   }
  //   if (!is_null($res)) {
  //     Utils::tagTree($res, ['sourceId' => $card->getId()]);
  //   }

  //   return $res;
  // }


  const HAND = 'hand';
  const DECK = 'deck';
  const DISCARD = 'discard';
}
