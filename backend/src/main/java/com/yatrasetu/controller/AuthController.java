package com.yatrasetu.controller;

import com.yatrasetu.dto.AuthDtos.*;
import com.yatrasetu.security.YatraUserPrincipal;
import com.yatrasetu.service.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication & Session Security")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthSessionResponse register(
            @Valid @RequestBody RegisterRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        return authService.register(req, httpReq, httpRes);
    }

    @PostMapping("/login")
    public AuthSessionResponse login(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        return authService.login(req, httpReq, httpRes);
    }

    @PostMapping("/refresh")
    public AuthSessionResponse refresh(
            @RequestBody(required = false) RefreshRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        return authService.refresh(req == null ? null : req.refreshToken(), httpReq, httpRes);
    }

    @PostMapping("/logout")
    public Map<String, String> logout(
            @RequestBody(required = false) RefreshRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        authService.logout(req == null ? null : req.refreshToken(), httpReq, httpRes);
        return Map.of("message", "Signed out successfully.");
    }

    @GetMapping("/me")
    public UserSummaryDto me() {
        YatraUserPrincipal principal = YatraUserPrincipal.requireCurrent();
        return authService.getMe(principal.id());
    }

    @PostMapping("/forgot-password")
    public PasswordResetTriggerResponse forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest req,
            HttpServletRequest httpReq) {
        return authService.triggerForgotPassword(req, httpReq);
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return Map.of("message", "Your password has been reset. You can now sign in with your new password.");
    }

    @PostMapping("/verify-email")
    public UserSummaryDto verifyEmail(@Valid @RequestBody VerifyEmailRequest req) {
        return authService.verifyEmail(req.token());
    }

    @PostMapping("/resend-verification")
    public PasswordResetTriggerResponse resendVerification() {
        YatraUserPrincipal principal = YatraUserPrincipal.requireCurrent();
        return authService.resendEmailVerification(principal.id());
    }
}
