<?php

namespace Bga\Games\Sanctuary\Tiles\Buildings;

use Bga\Games\Sanctuary\Constants\Icons;

class B135_Statue_N extends \Bga\Games\Sanctuary\Models\Building
{
  public function __construct($row)
  {
    parent::__construct($row);
    $this->id = 'B135_Statue_N';
    $this->name = clienttranslate("Statue");
    $this->appeal = 8;
    $this->gender = 'N';
    //effect = '#####prerequisite discard 4 tiles';
    // Not a placement prerequisite: this is an action cost (discard 4 tiles), handled elsewhere
  }
}
