'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { PRODUCT_COLS } from '@/lib/catalog';

// Încarcă produsele active (sau toate, pentru admin, prin regulile din baza de date).
export function useProducts() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    supabase.from('es_products').select(PRODUCT_COLS).eq('status', 'Activ').order('id').then(({ data, error }) => {
      if (!alive) return;
      if (error) setError('Nu am putut încărca produsele. Încearcă din nou.');
      setProducts(data || []);
    });
    return () => { alive = false; };
  }, []);
  return { products, error };
}
