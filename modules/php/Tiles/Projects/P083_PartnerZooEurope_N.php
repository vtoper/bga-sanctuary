<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;
use Bga\Games\Sanctuary\Constants\Effects;

class P083_PartnerZooEurope_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P083_PartnerZooEurope_N';
    $this->name = clienttranslate("Partner Zoo Europe");
    $this->appeal = 0;
    $this->strength = 3;
    $this->gender = 'N';
    $this->continents = [Icons::EUROPE];
    $this->effect = [Effects::TAKE_TILE => Icons::EUROPE];
    $this->reduction = [Icons::EUROPE => 2];
  }
}
