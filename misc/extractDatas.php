<?php

// Script to extract tile data from PHP tile classes for Sanctuary
// and save it as a JavaScript file

// Mock clienttranslate function
function clienttranslate($str) {
  return $str;
}

// Include the tile list
include_once '../modules/php/Tiles/list.inc.php';

// Function to get tile data by reading the class file
function getTileData($tileId) {
  $t = explode('_', $tileId);
  $prefixes = [
    'A' => 'Animals',
    'B' => 'Buildings',
    'P' => 'Projects',
    'O' => 'OpenAreas',
  ];
  
  if (!isset($prefixes[$t[0][0]])) {
    return null;
  }
  
  $prefix = $prefixes[$t[0][0]];
  $file = "../modules/php/Tiles/$prefix/$tileId.php";
  
  if (!file_exists($file)) {
    return null;
  }
  
  // Read the file and extract the properties
  $content = file_get_contents($file);
  
  $data = [
    'id' => $tileId,
  ];
  
  // Extract name
  if (preg_match('/\$this->name\s*=\s*clienttranslate\("([^"]*)"\)/', $content, $matches)) {
    $data['name'] = $matches[1];
  } elseif (preg_match("/\$this->name\s*=\s*'([^']*)'/", $content, $matches)) {
    $data['name'] = $matches[1];
  }
  
  // Extract appeal - can be a string or number
  // Handle: $this->appeal = '2 per ' . Icons::PREDATOR;
  // Or: $this->appeal = 3;
  if (preg_match('/\$this->appeal\s*=\s*(\d+)/', $content, $matches)) {
    $data['appeal'] = (int)$matches[1];
  } elseif (preg_match('/\$this->appeal\s*=\s*[\'"]([^\'"]*)[\'"]\s*\.\s*Icons::([A-Z_]+)/', $content, $matches)) {
    $data['appeal'] = $matches[1] . $matches[2];
  } elseif (preg_match('/\$this->appeal\s*=\s*[\'"]([^\'"]*)[\'"]/', $content, $matches)) {
    $data['appeal'] = $matches[1];
  }
  
  // Extract strength
  if (preg_match('/\$this->strength\s*=\s*(\d+)/', $content, $matches)) {
    $data['strength'] = (int)$matches[1];
  }
  
  // Extract gender
  if (preg_match('/\$this->gender\s*=\s*[\'"](.*?)[\'"]/', $content, $matches)) {
    $data['gender'] = $matches[1];
  }
  
  // Extract pair
  if (preg_match('/\$this->pair\s*=\s*[\'"](.*?)[\'"]/', $content, $matches)) {
    $data['pair'] = $matches[1];
  }
  
  // Extract categories as array
  if (preg_match('/\$this->categories\s*=\s*\[([^\]]*)\]/', $content, $matches)) {
    $categories = parseArrayString($matches[1]);
    $data['categories'] = $categories;
  }
  
  // Extract continents as array
  if (preg_match('/\$this->continents\s*=\s*\[([^\]]*)\]/', $content, $matches)) {
    $continents = parseArrayString($matches[1]);
    $data['continents'] = $continents;
  }
  
  // Extract effect as array
  if (preg_match('/\$this->effect\s*=\s*\[([^\]]*)\]/', $content, $matches)) {
    $effect = parseArrayString($matches[1]);
    $data['effect'] = $effect;
  }
  
  // Extract prerequisites (for Buildings)
  if (preg_match('/\$this->prerequisites\s*=\s*\[([^\]]*)\]/', $content, $matches)) {
    $prerequisites = parseAssociativeArrayString($matches[1]);
    $data['prerequisites'] = $prerequisites;
  }
  
  // Extract reduction (for Projects)
  if (preg_match('/\$this->reduction\s*=\s*\[([^\]]*)\]/', $content, $matches)) {
    $reduction = parseAssociativeArrayString($matches[1]);
    $data['reduction'] = $reduction;
  }
  
  // Determine type from prefix
  $data['type'] = strtolower($prefix);
  
  return $data;
}

// Helper function to parse array string like "Icons::ROCK, Icons::PREDATOR"
function parseArrayString($str) {
  $str = trim($str);
  if ($str === '') {
    return [];
  }
  
  $items = explode(',', $str);
  $result = [];
  foreach ($items as $item) {
    $item = trim($item);
    // Remove Icons:: or other namespace prefixes
    if (strpos($item, '::') !== false) {
      $parts = explode('::', $item);
      $item = end($parts);
    }
    $result[] = $item;
  }
  return $result;
}

// Helper function to parse associative array like "Icons::AUSTRALIA => 2"
function parseAssociativeArrayString($str) {
  $str = trim($str);
  if ($str === '') {
    return (object)[];
  }
  
  $pairs = explode(',', $str);
  $result = [];
  foreach ($pairs as $pair) {
    $pair = trim($pair);
    if (strpos($pair, '=>') !== false) {
      $parts = explode('=>', $pair);
      $key = trim($parts[0]);
      $value = trim($parts[1]);
      
      // Remove namespace from key
      if (strpos($key, '::') !== false) {
        $keyParts = explode('::', $key);
        $key = end($keyParts);
      }
      
      $result[$key] = (int)$value;
    }
  }
  return (object)$result;
}

// Extract tile data
$tiles = [];
foreach ($cardIds as $tileId) {
  $tileData = getTileData($tileId);
  if (!is_null($tileData)) {
    $tiles[$tileId] = $tileData;
  }
}

// Save to JavaScript file
$fp = fopen('../modules/js/tileDatas.js', 'w');
fwrite($fp, 'const TILES_DATA = ' . json_encode($tiles, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . ';');
fclose($fp);

echo "Tile data extracted successfully. Total tiles: " . count($tiles) . "\n";
echo "Saved to: ../modules/js/tileDatas.js\n";
