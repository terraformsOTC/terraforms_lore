// Kept out of search indexes, sitemap, navigation, and robots.txt.
export const metadata = {
  title: '113isms',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function ArchiveLayout({ children }) {
  return children;
}
