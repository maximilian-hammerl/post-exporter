/** Sent from the extension's page to the script in the forum tab. Messages can only contain JSON, so no `URL` */
export type LoadRequest = {
  type: 'load';
  url: string;
};

export type LoadResponse =
  | {
      isLoaded: true;
      /** Address after redirects */
      url: string;
      contentType: string;
      /** Base64, because messages cannot contain binary data in Chrome */
      content: string;
    }
  | {
      isLoaded: false;
      reason: string;
      /** Whether it could work later */
      isTemporary: boolean;
    };
