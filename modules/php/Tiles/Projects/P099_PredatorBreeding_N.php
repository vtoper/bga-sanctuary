<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;

class P099_PredatorBreeding_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P099_PredatorBreeding_N';
    $this->name = clienttranslate("Predator Breeding");
    $this->appeal = '2 per connected ' . Icons::PREDATOR;
    $this->strength = 3;
    $this->gender = 'N';
    //effect = '';
    $this->categories = [Icons::PREDATOR];
  }
}
