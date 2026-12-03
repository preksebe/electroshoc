import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Toast, CompareTray, SaleBar } from '@/components/Overlays';

export default function ShopLayout({ children }) {
  return (
    <div className="shop">
      <SaleBar />
      <Header />
      <Toast top={76} />
      <main className="wrap main">{children}</main>
      <CompareTray />
      <Footer />
    </div>
  );
}
