import { AnkiConnectService } from "./services/anki-connect.service";
import { TranslateService } from "./services/translate.service";

export const Share = {
  services: {
    ankiConnect: new AnkiConnectService(),
    translate: new TranslateService(),
  },
};
