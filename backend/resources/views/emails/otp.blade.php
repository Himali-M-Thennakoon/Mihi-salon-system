<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Mihi  OTP Verification</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #fdf2f8; padding: 30px;">
    <div style="max-width: 500px; margin: auto; background: #ffffff; padding: 30px; border-radius: 10px; border: 1px solid #fbcfe8;">
        <h2 style="color: #be185d; text-align: center;">Mihi Bridal & Beauty Salon</h2>
        <p style="color: #374151; font-size: 16px;">Hi <strong>{{ $userName }}</strong>,</p>
        <p style="color: #374151; font-size: 15px;">Thank you for registering with Mihi Bridal & Beauty Salon! Please use the verification code below to activate your account:</p>
        
        <div style="text-align: center; margin: 25px 0;">
            <span style="display: inline-block; background-color: #fce7f3; color: #be185d; font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 12px 24px; border-radius: 8px; border: 1px dashed #be185d;">
                {{ $otp }}
            </span>
        </div>

        <p style="color: #6b7280; font-size: 13px;">This code will expire in <strong>10 minutes</strong>. If you did not request this, please ignore this email.</p>
    </div>
</body>
</html>