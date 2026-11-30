import React, { memo } from 'react';
import { Home, Grid, User, Bell, Search, ArrowLeft, ChevronRight, ChevronDown, Lock, Unlock, Key, Building2, DoorClosed, Sun, Moon, Sparkles, Lightbulb, Thermometer, Snowflake, Flame, Fan, Blinds, Tv, MonitorSmartphone, Music4, Play, Pause, SkipForward, SkipBack, Wifi, Copy, BellRing, BrushCleaning, Wrench, Settings, Shield, LogOut, Plus, Minus, MoreHorizontal, Power } from 'lucide-react-native';
import { colors, sizes } from '../../theme';
const defaultIconProps = {
  size: sizes.iconMedium,
  color: colors.gray700,
  strokeWidth: 2
};

// Navigation & UI
export const HomeIcon = memo(props => <Home {...defaultIconProps} {...props} />);
export const GridIcon = memo(props => <Grid {...defaultIconProps} {...props} />);
export const UserIcon = memo(props => <User {...defaultIconProps} {...props} />);
export const BellIcon = memo(props => <Bell {...defaultIconProps} {...props} />);
export const SearchIcon = memo(props => <Search {...defaultIconProps} {...props} />);
export const ArrowLeftIcon = memo(props => <ArrowLeft {...defaultIconProps} {...props} />);
export const ChevronRightIcon = memo(props => <ChevronRight {...defaultIconProps} {...props} />);
export const ChevronDownIcon = memo(props => <ChevronDown {...defaultIconProps} {...props} />);
export const MoreHorizontalIcon = memo(props => <MoreHorizontal {...defaultIconProps} {...props} />);

// Security
export const LockIcon = memo(props => <Lock {...defaultIconProps} {...props} />);
export const UnlockIcon = memo(props => <Unlock {...defaultIconProps} {...props} />);
export const KeyIcon = memo(props => <Key {...defaultIconProps} {...props} />);

// Hotel & Rooms
export const HotelIcon = memo(props => <Building2 {...defaultIconProps} {...props} />);
export const DoorIcon = memo(props => <DoorClosed {...defaultIconProps} {...props} />);

// Lighting & Ambience
export const SunIcon = memo(props => <Sun {...defaultIconProps} {...props} />);
export const MoonIcon = memo(props => <Moon {...defaultIconProps} {...props} />);
export const SparklesIcon = memo(props => <Sparkles {...defaultIconProps} {...props} />);
export const LampIcon = memo(props => <Lightbulb {...defaultIconProps} {...props} />);

// Climate
export const ThermometerIcon = memo(props => <Thermometer {...defaultIconProps} {...props} />);
export const SnowflakeIcon = memo(props => <Snowflake {...defaultIconProps} {...props} />);
export const FlameIcon = memo(props => <Flame {...defaultIconProps} {...props} />);
export const FanIcon = memo(props => <Fan {...defaultIconProps} {...props} />);

// Curtains
export const CurtainsIcon = memo(props => <Blinds {...defaultIconProps} {...props} />);
export const BlindsIcon = memo(props => <Blinds {...defaultIconProps} {...props} />);

// Entertainment
export const TvIcon = memo(props => <Tv {...defaultIconProps} {...props} />);
export const RemoteIcon = memo(props => <MonitorSmartphone {...defaultIconProps} {...props} />);
export const MusicIcon = memo(props => <Music4 {...defaultIconProps} {...props} />);
export const PlayIcon = memo(props => <Play {...defaultIconProps} {...props} />);
export const PauseIcon = memo(props => <Pause {...defaultIconProps} {...props} />);
export const SkipForwardIcon = memo(props => <SkipForward {...defaultIconProps} {...props} />);
export const SkipBackIcon = memo(props => <SkipBack {...defaultIconProps} {...props} />);

// Connectivity
export const WifiIcon = memo(props => <Wifi {...defaultIconProps} {...props} />);

// Hotel Services
export const ReceptionIcon = memo(props => <BellRing {...defaultIconProps} {...props} />);
export const HousekeepingIcon = memo(props => <BrushCleaning {...defaultIconProps} {...props} />);
export const MaintenanceIcon = memo(props => <Wrench {...defaultIconProps} {...props} />);

// Profile
export const SettingsIcon = memo(props => <Settings {...defaultIconProps} {...props} />);
export const ShieldIcon = memo(props => <Shield {...defaultIconProps} {...props} />);
export const LogoutIcon = memo(props => <LogOut {...defaultIconProps} {...props} />);

// Controls
export const PlusIcon = memo(props => <Plus {...defaultIconProps} {...props} />);
export const MinusIcon = memo(props => <Minus {...defaultIconProps} {...props} />);
export const PowerIcon = memo(props => <Power {...defaultIconProps} {...props} />);
export const CopyIcon = memo(props => <Copy {...defaultIconProps} {...props} />);
