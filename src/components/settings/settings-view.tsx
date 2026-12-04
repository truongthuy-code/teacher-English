"use client";

import { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SuccessBanner } from "@/components/ui/state-banner";
import { Switch } from "@/components/ui/switch";

export function SettingsView() {
  const { teacher, updateTeacherProfile, resetDemoData } = useDemoStore();
  const [fullName, setFullName] = useState(teacher.fullName);
  const [roleTitle, setRoleTitle] = useState(teacher.roleTitle);
  const [schoolName, setSchoolName] = useState(teacher.schoolName);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(
    teacher.dailyGoalMinutes
  );
  const [speechRate, setSpeechRate] = useState(teacher.preferredSpeechRate);
  const [showPhoneticByDefault, setShowPhoneticByDefault] = useState(true);
  const [showVietnameseByDefault, setShowVietnameseByDefault] = useState(true);
  const [dailyReminder, setDailyReminder] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    updateTeacherProfile({
      fullName: fullName.trim() || teacher.fullName,
      roleTitle: roleTitle.trim() || teacher.roleTitle,
      schoolName: schoolName.trim() || teacher.schoolName,
      dailyGoalMinutes,
      preferredSpeechRate: speechRate,
    });
    setSavedNotice(
      "Đã lưu tùy chọn học tập và đồng bộ lên Dashboard (Chế độ Demo)."
    );
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleResetDemo = () => {
    resetDemoData();
    setFullName("Nguyễn Minh Anh");
    setRoleTitle("Giáo viên Tin học & Toán");
    setSchoolName("THPT Nguyễn Huệ");
    setDailyGoalMinutes(15);
    setSpeechRate(0.9);
    setSavedNotice("Đã khôi phục toàn bộ dữ liệu mẫu mặc định.");
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Cài đặt tài khoản & học tập"
        description="Tùy chỉnh thông tin giáo viên, mục tiêu mỗi ngày và hỗ trợ phát âm phù hợp với bạn."
        action={
          <Button type="submit">
            <Save className="h-4 w-4" />
            Lưu thay đổi
          </Button>
        }
      />

      {savedNotice ? (
        <SuccessBanner
          title={savedNotice}
          description="Khi kết nối Supabase ở giai đoạn sau, các thiết lập này sẽ tự động đồng bộ trên mọi thiết bị."
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Hồ sơ giáo viên</CardTitle>
          <CardDescription>
            Thông tin hiển thị trong không gian học tập cá nhân
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="text-base">
                {teacher.avatarInitials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold text-slate-900">{fullName}</p>
              <p className="text-xs text-slate-500">{teacher.email}</p>
            </div>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="full-name"
                className="text-xs font-medium text-slate-700"
              >
                Họ và tên
              </label>
              <Input
                id="full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="role-title"
                className="text-xs font-medium text-slate-700"
              >
                Chuyên môn giảng dạy
              </label>
              <Input
                id="role-title"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="school-name"
                className="text-xs font-medium text-slate-700"
              >
                Đơn vị công tác
              </label>
              <Input
                id="school-name"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trải nghiệm học tiếng Anh</CardTitle>
          <CardDescription>
            Thiết lập nhẹ nhàng, phù hợp người mới bắt đầu lại tiếng Anh
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="daily-minutes"
                className="text-xs font-medium text-slate-700"
              >
                Mục tiêu học mỗi ngày
              </label>
              <select
                id="daily-minutes"
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value={10}>10 phút / ngày (Nhẹ nhàng)</option>
                <option value={15}>15 phút / ngày (Khuyên dùng)</option>
                <option value={25}>25 phút / ngày (Tiến bộ nhanh)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="speech-rate"
                className="text-xs font-medium text-slate-700"
              >
                Tốc độ đọc phát âm mặc định
              </label>
              <select
                id="speech-rate"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value={0.75}>Chậm (0.75x — dễ nghe từng từ)</option>
                <option value={0.9}>Vừa phải (0.9x — khuyên dùng)</option>
                <option value={1}>Tự nhiên (1.0x)</option>
              </select>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Hiển thị phiên âm IPA mặc định
                </p>
                <p className="text-xs text-slate-500">
                  Giúp bạn dễ đọc đúng trọng âm và âm cuối của từng câu
                </p>
              </div>
              <Switch
                checked={showPhoneticByDefault}
                onCheckedChange={setShowPhoneticByDefault}
                aria-label="Hiển thị phiên âm mặc định"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Hiển thị nghĩa tiếng Việt song song
                </p>
                <p className="text-xs text-slate-500">
                  Có thể bật/tắt nhanh trong lúc học để tự kiểm tra trí nhớ
                </p>
              </div>
              <Switch
                checked={showVietnameseByDefault}
                onCheckedChange={setShowVietnameseByDefault}
                aria-label="Hiển thị nghĩa tiếng Việt song song"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Nhắc học nhẹ nhàng mỗi tối
                </p>
                <p className="text-xs text-slate-500">
                  Gợi ý ôn 5 câu CORE trước ngày lên lớp tiếp theo
                </p>
              </div>
              <Switch
                checked={dailyReminder}
                onCheckedChange={setDailyReminder}
                aria-label="Nhắc học nhẹ nhàng mỗi tối"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dữ liệu Demo</CardTitle>
          <CardDescription>
            Khôi phục toàn bộ môn học, tài liệu và tiến độ mẫu về trạng thái ban đầu
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={handleResetDemo}>
            <RotateCcw className="h-4 w-4" />
            Khôi phục dữ liệu mẫu
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
