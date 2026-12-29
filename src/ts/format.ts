import { registerCustomTooltip } from './framework/utils';
import { TILES_DATA } from './tileDatas';
import { Tiles } from './Tiles';

const SVG_ICONS = [];
const ICONS = [...SVG_ICONS];

export const formatIcon = function (name: string, n = null, lowerCase = true) {
  let type = lowerCase ? name.toLowerCase() : name;

  const NO_TEXT_ICONS = [];
  let noText = NO_TEXT_ICONS.includes(name);
  let text = n == null ? '' : `<span>${n}</span>`;

  if (SVG_ICONS.includes(type)) {
    let icon = `<i class='svgicon-${type}'>`;
    icon += '</i>';
    return text + icon;
  }

  return `${noText ? text : ''}<div class="icon-container icon-container-${type}"><div class="sanctuary-icon icon-${type}">${noText ? '' : text}</div></div>`;
};

export const formatString = function (str: string) {
  str = str.replaceAll('\n', '<br />');
  ICONS.forEach((name) => {
    str = str.replaceAll(new RegExp('<' + name + '>', 'g'), formatIcon(name));
  });
  str = str.replaceAll(new RegExp('<bullet>', 'g'), '&nbsp;&nbsp;·');
  str = str.replace(/\{\{([^\}]+)\}\}/gi, '<span class="emph">$1</span>'); // Replace {{my wrapped text}} by <span class="emph">my wrapped text</span>

  return str;
};

export const logOverride = {
  card_name: (args: { card_name: string }) => {
    return `<span class='log-action-card-name'>${args.card_name}</span>`;
  },
  tile_name: (args: { tile_id: string; tile_name: string }) => {
    let name = args.tile_name;
    let id = '';

    const tileData = TILES_DATA[args.tile_id];
    if (tileData && tileData.name) {
      name = _(tileData.name);
      const tile = { id: args.tile_id, location: '', pId: 0, x: 0, y: 0, state: 0, extraDatas: '' };
      id = ` id="${registerCustomTooltip(Tiles.buildTileTooltipHtml(tile))}"`;
    }

    return `<span class='log-tile-name' ${id}>${name}</span>`;
  },
};

export const onLogAdded = {};
