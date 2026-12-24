<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;
use Bga\Games\Sanctuary\Constants\Effects;

class P079_ExpertInSmallAnimals_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P079_ExpertInSmallAnimals_N';
    $this->name = clienttranslate("Expert in Small Animals");
    $this->appeal = 0;
    $this->strength = 4;
    $this->gender = 'N';
    $this->effect = [Effects::TAKE_TILE => Icons::SMALL_ANIMALS];
    //effect = 'immediate take 1 small animal from the display####ongoingplay small animal tile with 1 less action strength';
    $this->reduction = [Icons::SMALL_ANIMALS => 1];
  }
}
