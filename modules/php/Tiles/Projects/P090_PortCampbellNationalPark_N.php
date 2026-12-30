<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;

class P090_PortCampbellNationalPark_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P090_PortCampbellNationalPark_N';
    $this->name = clienttranslate("Port Campbell National Park");
    $this->appeal = 4;
    $this->strength = 4;
    $this->gender = 'N';
    $this->categories = [Icons::ROCK];
    $this->continents = [Icons::AUSTRALIA];
    $this->release = true;
    $this->releaseIcon = Icons::AUSTRALIA;
  }
}
