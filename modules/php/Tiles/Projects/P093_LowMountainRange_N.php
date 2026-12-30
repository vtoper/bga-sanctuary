<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;

class P093_LowMountainRange_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P093_LowMountainRange_N';
    $this->name = clienttranslate("Low Mountain Range");
    $this->appeal = 4;
    $this->strength = 4;
    $this->gender = 'N';
    $this->categories = [Icons::FOREST, Icons::ROCK];
    $this->release = true;
    $this->releaseIcon = Icons::BIRD;
  }
}
