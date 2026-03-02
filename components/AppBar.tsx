
import React from 'react';
import type { View } from '../types';

/**
 * @deprecated functionality moved to DashboardScreen header burger menu
 */
const AppBar: React.FC<{ onBack: () => void; onNavigate: (v: View) => void }> = () => null;
export default AppBar;
