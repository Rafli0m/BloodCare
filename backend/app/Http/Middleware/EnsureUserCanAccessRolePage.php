<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserCanAccessRolePage
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $requestedRole = (string) $request->route('role');

        if (! $user) {
            return redirect('/login');
        }

        $allowedSlugs = $user->roles()
            ->pluck('name')
            ->map(fn (string $role) => User::ROLE_SLUGS[$role] ?? str_replace('_', '-', $role))
            ->values();

        if ($user->hasPermission('manage_roles') || $allowedSlugs->contains($requestedRole)) {
            return $next($request);
        }

        $primaryRoleSlug = $user->primaryRoleSlug();

        return $primaryRoleSlug
            ? redirect("/roles/{$primaryRoleSlug}")
            : abort(403, 'User belum memiliki role.');
    }
}
