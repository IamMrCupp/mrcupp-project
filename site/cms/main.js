import CMS from '@sveltia/cms';
import { config } from './config.js';
import { embedButtons } from './embeds.js';

for (const button of embedButtons) CMS.registerEditorComponent(button);
CMS.init({ config });
