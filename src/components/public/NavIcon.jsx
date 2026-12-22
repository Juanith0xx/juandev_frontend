const paths = {
  calendar: 'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M9 15l2 2 4-4',
  chat: 'M4 4h16v13H9l-5 4z M8 9h8 M8 13h5',
  more: 'M5 12h.5 M12 12h.5 M19 12h.5',
  home: 'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
  work: 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v2h4v-2',
  user: 'M20 21v-2a7 7 0 0 0-14 0v2 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13 M16 16l5 5',
  arrow: 'M5 19 19 5 M7 5h12v12',
  close: 'm6 6 12 12 M18 6 6 18',
  layers: 'm12 3 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  shield: 'm12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6',
  activity: 'M2 12h5l3-7 4 14 3-7h5',
  terminal: 'm4 6 6 6-6 6 M13 18h7',
};
export default function NavIcon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.menu} /></svg>;
}
