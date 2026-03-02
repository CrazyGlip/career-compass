
import { createClient } from '@supabase/supabase-js';

// Поддержка переменных окружения с фоллбэком на дефолтные значения (для обратной совместимости локально)
const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL || 'https://yrlxygbsmfndcfntdmon.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlybHh5Z2JzbWZuZGNmbnRkbW9uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2MjY3ODMsImV4cCI6MjA3OTIwMjc4M30.D6zrwrvHuIivRGM7nedRsJ2idh_TBmWs3AYCnpBeEV0';

export const supabase = (SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_URL !== 'YOUR_URL_HERE')
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
