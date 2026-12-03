import '../ds.css';
import './app.css';
import ShopProvider from '@/components/ShopProvider';

export const metadata = {
  title: 'electroshoc.ro · Televizoare, monitoare și periferice',
  description: 'Televizoare, monitoare și periferice. Plată ramburs sau prin transfer, livrare la adresă sau ridicare personală.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="ro">
      <body>
        <ShopProvider>{children}</ShopProvider>
      </body>
    </html>
  );
}
