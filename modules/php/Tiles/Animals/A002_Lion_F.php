<?php

namespace Bga\Games\Sanctuary\Tiles\Animals;

use Bga\Games\Sanctuary\Constants\Effects;
use Bga\Games\Sanctuary\Constants\Icons;

class A002_Lion_F extends \Bga\Games\Sanctuary\Models\Animal
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'A002_Lion_F';
    $this->name = clienttranslate("Lion");
    $this->appeal = '2 per ' . Icons::PREDATOR;
    $this->strength = 4;
    $this->gender = 'F';
    $this->effect = [Effects::HUNTER => 2];
    $this->categories = [Icons::ROCK, Icons::PREDATOR];
    $this->continents = [Icons::AFRICA];
    $this->pair = 'A001_Lion_M';
  }
}
