/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fonturile facturii PDF trebuie să ajungă și pe serverul Vercel.
  outputFileTracingIncludes: {
    '/api/factura/[no]': ['./lib/fonts/**'],
    '/api/comanda/email': ['./lib/fonts/**']
  }
};
export default nextConfig;
