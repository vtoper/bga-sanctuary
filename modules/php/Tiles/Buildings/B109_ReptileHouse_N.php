<?php

namespace Bga\Games\Sanctuary\Tiles\Buildings;

use Bga\Games\Sanctuary\Constants\Icons;

class B109_ReptileHouse_N extends \Bga\Games\Sanctuary\Models\Building
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'B109_ReptileHouse_N';
    $this->name = clienttranslate("Reptile House");
    $this->appeal = '2 per adjacent ' . Icons::REPTILE;
    $this->gender = 'N';
    //effect = '#####prerequisite next to 1 reptile';
    $this->prerequisites = [Icons::REPTILE => 1];
    $this->categories = [Icons::REPTILE];
  }
}
