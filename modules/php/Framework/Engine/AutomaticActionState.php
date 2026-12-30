<?php

declare(strict_types=1);

namespace Bga\Games\sanctuary\Framework\Engine;

use Bga\GameFramework\StateType;
use Bga\Games\sanctuary\Game;
use Bga\Games\sanctuary\Managers\Players;
use Bga\Games\sanctuary\Framework\Models\Player;
use Bga\Games\Sanctuary\FlowConvertor;
use Bga\Games\Sanctuary\Managers\Tiles;


class AutomaticActionState extends \Bga\GameFramework\States\GameState
{
    function __construct(
        protected Game $game,
        public int $id,
        public \Bga\GameFramework\StateType $type,
        public ?string $name = null,
        public string $description = '',
        public string $descriptionMyTurn = '',
        public array $transitions = [],
        public bool $updateGameProgression = false,
        public string|int|null $initialPrivate = null,
        protected ?AbstractNode $node = null
    ) {
        parent::__construct(
            $game,
            id: $id,
            type: $type,
            name: $name,
            description: $description,
            descriptionMyTurn: $descriptionMyTurn,
            transitions: $transitions,
            updateGameProgression: $updateGameProgression,
            initialPrivate: $initialPrivate,
        );
        $this->node = $node;
    }

    public function getCustomStateDescription()
    {
        return null;
    }

    public function getNode()
    {
        if ($this->node !== null) {
            return $this->node;
        }

        return Engine::getNextUnresolved();
    }

    public function getNodeArgs($field = null, $default = null)
    {
        $args = [];

        // $node = Engine::getNextUnresolved(); // to force refresh of node
        $node = $this->getNode(); // to see
        if ($node !== null) {
            $args = $node->getArgs() ?? [];
        }

        if ($field !== null) {
            return $args[$field] ?? $default;
        }

        return $args;
    }

    public function getSource()
    {
        if ($this->getSourceId() !== null) {
            return Tiles::get($this->getSourceId());
        }
        return null;
    }

    public function getSourceId()
    {
        return $this->getNode()->getInfo()['sourceId'] ?? null;
    }

    public function isAutomatic()
    {
        return $this->type === StateType::GAME;
    }

    public function isOptional()
    {
        return null;
    }

    public function isIrreversible()
    {
        return $this->getNode()->getInfo()["irreversible"] ?? false;
    }

    public function isDoable(int|Player $playerId): bool
    {
        return true;
    }

    public function isIndependent()
    {
        return $this->getNode()->getInfo()["independent"] ?? false;
    }

    public function getDescription()
    {
        return null;
    }

    protected function getPlayerId()
    {
        $argsPlayerId = $this->getNodeArgs("playerId");
        return $argsPlayerId ?? Players::getActiveId();
    }

    protected function getPlayer()
    {
        return Players::get($this->getPlayerId());
    }

    protected function resolve($args = [])
    {
        if ($this->isAutomatic() || ($args["automatic"] ?? false)) {
            return Engine::autoResolveAction($args);
        } else {
            return Engine::resolveAction($args);
        }
    }

    protected function resolveIrreversible($args = [])
    {
        if ($this->isAutomatic() || ($args["automatic"] ?? false)) {
            return Engine::autoResolveIrreversibleAction($args);
        } else {
            return Engine::resolveIrreversibleAction($args);
        }
    }

    /**
     * Given bonuses, compute the flow and insert them as childs (or on insertAfterFinishing node)
     */
    public function insertBonusesFlow($bonuses, $source = '', $sourceType = null, $sourceId = null)
    {
        if (empty($bonuses)) {
            return;
        }

        //    if (isset($bonuses[0]['type']) || isset($bonuses['type'])) {
        if (isset($bonuses['type'])) {
            // we already are receiving a node
            $immediate = $bonuses;
            $after = [];
        } else {
            list($immediate, $after) = FlowConvertor::getFlow($bonuses, $source, $sourceType, $sourceId);
        }
        Engine::insertOrUpdateParallelChilds($immediate, $this->node);
        Engine::pushAfterFinishingChilds($after, true);
    }

    /**
     * Update the args of current node
     * @param array $args : the keys/values that needs to get updated
     * Warning: resolve action must be call on the side
     */
    public function duplicateAction($args = [], $checkpoint = false)
    {
        // Duplicate the node and update the args
        if ($this->node === null) {
            $this->node = Engine::getNextUnresolved();
        }
        $node = $this->node->toArray();
        $node['type'] = Engine::NODE_LEAF;
        $node['childs'] = [];
        $node['args'] = array_merge($node['args'] ?? [], $args);
        $node['duplicate'] = true;
        unset($node['mandatory']); // Weird edge case
        $node = Engine::buildTree($node);
        // Insert it as a brother of current node and proceed
        $this->node->insertAsBrother($node);
        $this->node = $node; // test
        Engine::save();

        if ($checkpoint) {
            Engine::checkpoint();
        }
        // Engine::proceed();
    }

    public function getClassName()
    {
        $classname = get_class($this);
        if ($pos = strrpos($classname, '\\')) {
            return substr($classname, $pos + 1);
        }
        return $classname;
    }

    // protected function  checkListeners($method, $player, $args = [])
    // {
    //     $event = array_merge(
    //         [
    //             'pId' => $player->getId(),
    //             'type' => 'action',
    //             'action' => $this->getClassName(),
    //             'method' => $method,
    //         ],
    //         $args
    //     );

    //     $reaction = Tiles::getReaction($event);
    //     Engine::insertOrUpdateParallelChilds($reaction);
    // }

    protected function checkIconsListeners($icons, $player)
    {
        list($immediateReaction, $afterReaction) = Tiles::getIconsReaction($icons, $player, true);
        Engine::insertOrUpdateParallelChilds($immediateReaction);
        Engine::pushAfterFinishingChilds($afterReaction);
    }

    // public function checkAfterListeners($player, $args = [], $duringActionListener = true)
    // {
    //     if ($duringActionListener) {
    //         $this->checkListeners($this->getClassName(), $player, $args);
    //     }
    //     $this->checkListeners('ImmediatelyAfter' . $this->getClassName(), $player, $args);
    //     $this->checkListeners('After' . $this->getClassName(), $player, $args);
    // }
}
