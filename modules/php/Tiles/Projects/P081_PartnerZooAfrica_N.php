<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;
use Bga\Games\Sanctuary\Constants\Effects;

class P081_PartnerZooAfrica_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P081_PartnerZooAfrica_N';
    $this->name = clienttranslate("Partner Zoo Africa");
    $this->appeal = 0;
    $this->strength = 3;
    $this->gender = 'N';
    //effect = 'immediate take 1 africa tile from the display####ongoingplay africa tile with 2 less action strength';
    $this->continents = [Icons::AFRICA];
    $this->effect = [Effects::TAKE_TILE => Icons::AFRICA];
    $this->reduction = [Icons::AFRICA => 2];
  }
}
