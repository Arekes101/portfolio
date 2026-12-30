import { projects } from '../content.js';

/**
 * The scenes in order, for the way signs at the edge of the window. `mark` draws what the dot is there, in a box of
 * 16 by 16.
 */
export const chapters = [
  { id: 'top', label: 'Start', mark: 'M8 3a5 5 0 1 0 .01 0z' },
  { id: 'seats', label: projects.seats.name, mark: 'M5.6 3h4.8A2.6 2.6 0 0 1 13 5.6v4.8a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 10.4V5.6A2.6 2.6 0 0 1 5.6 3z' },
  { id: 'search', label: projects.search.name, mark: 'M6.4 1.5h3.2v13H6.4z' },
  { id: 'payment', label: projects.payment.name, mark: 'M8 1.5a6.5 6.5 0 1 0 .01 0z' },
  { id: 'journey', label: 'Inside Banking Services', mark: 'M5 2.5a3.4 3.4 0 1 0 .01 0zM0 9.2l16 4.6v1.8L0 11z' },
  { id: 'balance', label: projects.balance.name, mark: 'M9.5 1.6a3.4 3.4 0 1 0 .01 0zM0 13q4-5 8-2.6T16 9v6H0z' },
  { id: 'arcade', label: projects.arcade.name, mark: 'M8 4.4a3 3 0 1 0 .01 0zM2 12h12v2.4H2z' },
  { id: 'news', label: projects.news.name, mark: 'M8 1.5a6.5 6.5 0 1 0 .01 0zM8 3.7a4.3 4.3 0 1 1-.01 0z' },
  { id: 'plan', label: projects.grind.name, mark: 'M1.8 8.4l2-2 2.8 2.8 5.7-6.5 2.1 1.9-7.7 8.7z' },
  { id: 'practice', label: 'LeetCode', mark: 'M1 9h3.6v5.5H1zM6.2 5h3.6v9.5H6.2zM11.4 1.5H15v13h-3.6z' },
  { id: 'projects', label: 'All projects', mark: 'M2.8 6a2.2 2.2 0 1 0 .01 0zM7 6.4h9v3.4H7z' },
  { id: 'contact', label: 'Contact', mark: 'M4.5 4.5h7v7h-7z' },
];
