/** What happens to a payment on its way, in the order of the places on the track. */
export const STEPS = [
  { place: 'gate', name: 'Gateway', text: 'It checks the signed token first. Without a valid one, nothing gets any further.' },
  { place: 'pending', name: 'Pending', text: 'The payment is saved with a reference of its own before any money moves.' },
  { place: 'scales', name: 'Both or neither', text: 'Both accounts are locked, and both balances change in one database transaction.' },
  { place: 'success', name: 'Success', text: 'The payment is marked as done. If this answer gets lost, it is asked for again every 30 seconds, and the reference keeps the money from moving twice.' },
  { place: 'queue', name: 'Kafka', text: 'News of the payment waits in line here, so the bank never has to wait for whoever reads it.' },
  { place: 'bell', name: 'Notified', text: 'The notification service reads the news and writes it down. That is the end of the line.' },
];
