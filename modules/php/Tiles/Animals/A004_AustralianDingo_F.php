<?php

namespace Bga\Games\Sanctuary\Tiles\Animals;

use Bga\Games\Sanctuary\Constants\Effects;
use Bga\Games\Sanctuary\Constants\Icons;

class A004_AustralianDingo_F extends \Bga\Games\Sanctuary\Models\Animal
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'A004_AustralianDingo_F';
    $this->name = clienttranslate("Australian Dingo");
    $this->appeal = '1 per ' . Icons::PREDATOR;
    $this->strength = 2;
    $this->gender = 'F';
    $this->effect = [Effects::HUNTER => 1];
    $this->categories = [Icons::ROCK, Icons::PREDATOR];
    $this->continents = [Icons::AUSTRALIA];
    $this->pair = 'A003_AustralianDingo_M';
  }
}
