
export function ThemeScript() {
  const script = `
    (function () {
      try {
        var stored = window.localStorage.getItem('portfolio-theme');

        // Mode clair par défaut
        var theme = stored === 'dark' ? 'dark' : 'light';

        document.documentElement.setAttribute('data-theme', theme);
      } catch (e) {
        document.documentElement.setAttribute('data-theme', 'light');
      }
    })();
  `;

  // eslint-disable-next-line react/no-danger
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
