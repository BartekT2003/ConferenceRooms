using Microsoft.Azure.Functions.Worker;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using NotificationFunction.Data;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices((context, services) =>
    {
        services.AddDbContext<FunctionDbContext>(options =>
            options.UseSqlServer(
                context.Configuration["SqlConnectionString"]
                    ?? throw new InvalidOperationException("SqlConnectionString not configured")));
    })
    .Build();

host.Run();
