<?php

namespace Bga\Games\Sanctuary\Tiles\Projects;

use Bga\Games\Sanctuary\Constants\Icons;

class P098_PrimateBreeding_N extends \Bga\Games\Sanctuary\Models\Project
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'P098_PrimateBreeding_N';
    $this->name = clienttranslate("Primate Breeding");
    $this->appeal = '2 per connected ' . Icons::PRIMATE;
    $this->strength = 3;
    $this->gender = 'N';
    //effect = '';
    $this->categories = [Icons::PRIMATE];
  }
}
