// Deprecated — use lucide-react directly
// هذا الملف موجود للتوافق مع الاستيرادات القديمة فقط
import {
  LayoutDashboard, FileText, Users, Settings, Bell, Plus, Search,
  ArrowRight, ArrowLeft, Trash2, Copy, Eye, Clock, CheckCircle2,
  AlertCircle, HelpCircle, LogOut, Shield, CreditCard, Upload,
  Download, Play, MessageSquare, RefreshCw, Menu, X, UserCheck,
  UserSquare, Activity, BarChart3, GraduationCap, Layers, Check
} from "lucide-react";

const W = "h-4 w-4";
const createIcon = (Icon: any) => ({ className = W }: { className?: string }) => <Icon className={className} />;

export const IconDashboard = createIcon(LayoutDashboard);
export const IconExam = createIcon(FileText);
export const IconUsers = createIcon(Users);
export const IconSettings = createIcon(Settings);
export const IconBell = createIcon(Bell);
export const IconPlus = createIcon(Plus);
export const IconSearch = createIcon(Search);
export const IconArrowRight = createIcon(ArrowRight);
export const IconArrowLeft = createIcon(ArrowLeft);
export const IconArrowUpRight = createIcon(ArrowRight);
export const IconTrash = createIcon(Trash2);
export const IconCopy = createIcon(Copy);
export const IconEye = createIcon(Eye);
export const IconClock = createIcon(Clock);
export const IconCheck = createIcon(Check);
export const IconCheckCircle = createIcon(CheckCircle2);
export const IconAlert = createIcon(AlertCircle);
export const IconHelp = createIcon(HelpCircle);
export const IconLogOut = createIcon(LogOut);
export const IconShield = createIcon(Shield);
export const IconCreditCard = createIcon(CreditCard);
export const IconUpload = createIcon(Upload);
export const IconDownload = createIcon(Download);
export const IconPlay = createIcon(Play);
export const IconMessage = createIcon(MessageSquare);
export const IconRefresh = createIcon(RefreshCw);
export const IconMenu = createIcon(Menu);
export const IconX = createIcon(X);
export const IconUserCheck = createIcon(UserCheck);
export const IconUserSquare = createIcon(UserSquare);
export const IconActivity = createIcon(Activity);
export const IconBarChart = createIcon(BarChart3);
export const IconTeacher = createIcon(GraduationCap);
export const IconLayers = createIcon(Layers);
export const IconLogs = createIcon(FileText);
export const IconSupport = createIcon(HelpCircle);
export const IconEdit = createIcon(FileText);
export const IconCheckAll = createIcon(CheckCircle2);
export const IconFileText = createIcon(FileText);
