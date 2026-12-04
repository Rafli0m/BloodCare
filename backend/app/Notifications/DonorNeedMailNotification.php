<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DonorNeedMailNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $subjectLine,
        private readonly string $messageBody,
        private readonly ?string $facilityName = null,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $mail = (new MailMessage)
            ->subject("[BloodCare] {$this->subjectLine}")
            ->greeting("Halo {$notifiable->name},")
            ->line($this->messageBody);

        if ($this->facilityName) {
            $mail->line("Fasilitas terkait: {$this->facilityName}");
        }

        return $mail
            ->action('Buka Portal BloodCare', url('/login'))
            ->line('Terima kasih telah menjadi bagian dari jaringan pendonor BloodCare.');
    }
}
