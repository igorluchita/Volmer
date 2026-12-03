import {GTM_CONTAINER_ID} from '@/lib/google-consent';

export function GoogleTagManagerBody() {
  return <noscript><iframe
    src={`https://www.googletagmanager.com/ns.html?id=${GTM_CONTAINER_ID}`}
    height="0"
    width="0"
    style={{display: 'none', visibility: 'hidden'}}
    title="Google Tag Manager"
  /></noscript>;
}
