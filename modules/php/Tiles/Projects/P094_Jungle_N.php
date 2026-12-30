<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;

class P094_Jungle_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P094_Jungle_N';
    $this->name = clienttranslate("Jungle");
    $this->appeal = 4;
    $this->strength = 4;
    $this->gender = 'N';
    $this->categories = [Icons::FOREST, Icons::WATER];
    $this->release = true;
    $this->releaseIcon = Icons::PRIMATE;
  }
}
