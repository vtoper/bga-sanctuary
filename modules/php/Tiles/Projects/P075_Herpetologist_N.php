<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;
use Bga\Games\Sanctuary\Constants\Effects;

class P075_Herpetologist_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P075_Herpetologist_N';
    $this->name = clienttranslate("Herpetologist");
    $this->appeal = '1 per ' . Icons::REPTILE;
    $this->strength = 4;
    $this->gender = 'N';
    //effect = '####ongoingwhen you play a reptile, take 1 tile from the display';
    $this->categories = [Icons::REPTILE];
    $this->listeningIcon = Icons::REPTILE;
    $this->listeningBonuses = [[Effects::TAKE_TILE => 1]];
  }
}
