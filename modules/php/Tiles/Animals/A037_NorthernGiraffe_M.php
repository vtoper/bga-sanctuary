<?php

namespace Bga\Games\Sanctuary\Tiles\Animals;

use Bga\Games\Sanctuary\Constants\Icons;
use Bga\Games\Sanctuary\Constants\Effects;
use Bga\Games\Sanctuary\Models\Tile;

class A037_NorthernGiraffe_M extends \Bga\Games\Sanctuary\Models\Animal
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'A037_NorthernGiraffe_M';
    $this->name = clienttranslate("Northern Giraffe");
    $this->appeal = 7;
    $this->strength = 4;
    $this->gender = 'M';
    //effect = 'immediate take 1 building from the display';
    $this->effect = [Effects::TAKE_TILE => Tile::TILE_BUILDING];

    $this->categories = [Icons::FOREST, Icons::HERBIVORE];
    $this->continents = [Icons::AFRICA];
    $this->openAreas = ['SW'];
    $this->pair = 'A036_NorthernGiraffe_F';
  }
}
