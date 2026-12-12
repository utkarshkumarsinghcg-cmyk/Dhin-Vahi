// Native sharing helpers. Kept thin so screens stay free of Expo APIs.
import { Linking } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { whatsappUrl } from './billMessage';

/** Opens WhatsApp with a pre-filled message. Returns false when WhatsApp/wa.me cannot open. */
export async function sendWhatsApp(phoneE164: string | null, message: string): Promise<boolean> {
  const url = whatsappUrl(phoneE164, message);
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/** Renders HTML to a PDF file and opens the Android share sheet (WhatsApp, Gmail, Drive...). */
export async function sharePdfFromHtml(html: string, title?: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('SHARING_UNAVAILABLE');
  }
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: title,
    UTI: 'com.adobe.pdf',
  });
}
