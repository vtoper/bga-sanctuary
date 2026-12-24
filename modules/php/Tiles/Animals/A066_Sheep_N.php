<?php

namespace Bga\Games\Sanctuary\Tiles\Animals;

use Bga\Games\Sanctuary\Constants\Icons;

class A066_Sheep_N extends \Bga\Games\Sanctuary\Models\Animal
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'A066_Sheep_N';
    $this->name = clienttranslate("Sheep");
    $this->appeal = '3/9/18 for connected group of ' . Icons::PETTING_ZOO;
    $this->strength = 2;
    $this->gender = 'N';
    //effect = '';
    $this->categories = [Icons::UNDEFINED, Icons::PETTING_ZOO];
  }
}
