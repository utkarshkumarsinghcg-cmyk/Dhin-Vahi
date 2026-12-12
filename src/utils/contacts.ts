// Contacts import. Permission is requested only when the vendor taps the button.
import * as Contacts from 'expo-contacts';

export interface PickedContact {
  name: string;
  phone: string | null;
}

/**
 * Opens the system contact picker. Returns null when the vendor cancels.
 * Throws 'PERMISSION_DENIED' when contacts permission was refused.
 */
export async function pickContact(): Promise<PickedContact | null> {
  const { status } = await Contacts.requestPermissionsAsync();
  if (status !== 'granted') throw new Error('PERMISSION_DENIED');

  const contact = await Contacts.presentContactPickerAsync();
  if (!contact) return null;

  const name = (contact.name || [contact.firstName, contact.lastName].filter(Boolean).join(' ')).trim();
  const phone = contact.phoneNumbers?.[0]?.number?.replace(/[^\d+]/g, '') ?? null;

  return { name: name || '', phone };
}
