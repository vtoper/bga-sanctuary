<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;

class P073_Dendrologist_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P073_Dendrologist_N';
    $this->name = clienttranslate("Dendrologist");
    $this->appeal = '1 per connected ' . Icons::FOREST;
    $this->strength = 4;
    $this->gender = 'N';
    $this->categories = [Icons::FOREST];
    $this->reduction = [Icons::FOREST => 1];
  }
}
